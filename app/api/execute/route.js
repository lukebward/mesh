import { NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

const execAsync = promisify(exec);

// Configuration
const EXECUTION_TIMEOUT = parseInt(process.env.EXECUTION_TIMEOUT || '10000', 10);
const MAX_CODE_LENGTH = parseInt(process.env.MAX_CODE_LENGTH || '100000', 10);
const MAX_OUTPUT_LENGTH = parseInt(process.env.MAX_OUTPUT_LENGTH || '50000', 10);

export async function POST(request) {
    const startTime = Date.now();
    let filepath = null;

    try {
        const body = await request.json();
        const { code } = body;

        // Validation
        if (!code || typeof code !== 'string') {
            return NextResponse.json(
                { error: 'Invalid request: code must be a non-empty string' },
                { status: 400 }
            );
        }

        if (code.length > MAX_CODE_LENGTH) {
            return NextResponse.json(
                { error: `Code exceeds maximum length of ${MAX_CODE_LENGTH} characters` },
                { status: 400 }
            );
        }

        // Create a unique temporary file using crypto for better uniqueness
        const uniqueId = crypto.randomBytes(8).toString('hex');
        const filename = `mesh_exec_${uniqueId}.py`;
        filepath = path.join(os.tmpdir(), filename);

        await writeFile(filepath, code, 'utf-8');

        try {
            // Execute the code with timeout
            const { stdout, stderr } = await execAsync(`python3 "${filepath}"`, {
                timeout: EXECUTION_TIMEOUT,
                maxBuffer: MAX_OUTPUT_LENGTH * 2,
                env: {
                    ...process.env,
                    PYTHONUNBUFFERED: '1', // Ensure output isn't buffered
                },
            });

            const executionTime = Date.now() - startTime;

            // Combine stdout and stderr, truncate if necessary
            let output = stdout || '';
            if (stderr && !stdout) {
                output = stderr;
            } else if (stderr && stdout) {
                output = stdout + '\n--- stderr ---\n' + stderr;
            }

            if (output.length > MAX_OUTPUT_LENGTH) {
                output = output.slice(0, MAX_OUTPUT_LENGTH) + '\n\n[Output truncated...]';
            }

            return NextResponse.json({
                output: output || '',
                executionTime,
            });
        } catch (execError) {
            const executionTime = Date.now() - startTime;

            // Handle different error types
            if (execError.killed) {
                return NextResponse.json({
                    error: `Execution timed out after ${EXECUTION_TIMEOUT / 1000} seconds`,
                    executionTime,
                });
            }

            // Parse Python errors for better messages
            let errorMessage = execError.stderr || execError.message || 'Execution failed';

            // Clean up the error message
            if (errorMessage.includes(filepath)) {
                errorMessage = errorMessage.replace(new RegExp(filepath, 'g'), '<script>');
            }

            return NextResponse.json({
                error: errorMessage,
                executionTime,
            });
        }
    } catch (error) {
        console.error('API Error:', error);

        if (error instanceof SyntaxError) {
            return NextResponse.json(
                { error: 'Invalid JSON in request body' },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    } finally {
        // Cleanup temporary file
        if (filepath) {
            try {
                await unlink(filepath);
            } catch {
                // File may not exist if creation failed
            }
        }
    }
}
