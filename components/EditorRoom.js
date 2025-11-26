'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import CodeEditor from './CodeEditor';

// SVG Icons
const PlayIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M4 3L13 8L4 13V3Z" fill="currentColor" />
    </svg>
);

const MeshIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="4" cy="4" r="2" fill="white" />
        <circle cx="12" cy="4" r="2" fill="white" />
        <circle cx="4" cy="12" r="2" fill="white" />
        <circle cx="12" cy="12" r="2" fill="white" />
        <path d="M4 6V10M12 6V10M6 4H10M6 12H10" stroke="white" strokeWidth="1.5" />
    </svg>
);

const ClearIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);

const PythonIcon = () => (
    <svg width="16" height="16" viewBox="0 0 256 255" fill="none">
        <defs>
            <linearGradient id="pyBlue" x1="12.959%" y1="12.039%" x2="79.639%" y2="78.201%">
                <stop offset="0%" stopColor="#387EB8" />
                <stop offset="100%" stopColor="#366994" />
            </linearGradient>
            <linearGradient id="pyYellow" x1="19.128%" y1="20.579%" x2="90.742%" y2="88.429%">
                <stop offset="0%" stopColor="#FFE052" />
                <stop offset="100%" stopColor="#FFC331" />
            </linearGradient>
        </defs>
        <path d="M126.916.072c-64.832 0-60.784 28.115-60.784 28.115l.072 29.128h61.868v8.745H41.631S.145 61.355.145 126.77c0 65.417 36.21 63.097 36.21 63.097h21.61v-30.356s-1.165-36.21 35.632-36.21h61.362s34.475.557 34.475-33.319V33.97S194.67.072 126.916.072zM92.802 19.66a11.12 11.12 0 0 1 11.13 11.13 11.12 11.12 0 0 1-11.13 11.13 11.12 11.12 0 0 1-11.13-11.13 11.12 11.12 0 0 1 11.13-11.13z" fill="url(#pyBlue)" />
        <path d="M128.757 254.126c64.832 0 60.784-28.115 60.784-28.115l-.072-29.127H127.6v-8.745h86.441s41.486 4.705 41.486-60.712c0-65.416-36.21-63.096-36.21-63.096h-21.61v30.355s1.165 36.21-35.632 36.21h-61.362s-34.475-.557-34.475 33.32v56.013s-5.235 33.897 62.518 33.897zm34.114-19.586a11.12 11.12 0 0 1-11.13-11.13 11.12 11.12 0 0 1 11.13-11.131 11.12 11.12 0 0 1 11.13 11.13 11.12 11.12 0 0 1-11.13 11.13z" fill="url(#pyYellow)" />
    </svg>
);

const CopyIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v6A1.5 1.5 0 003.5 11H5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
);

const CheckIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M3 8L6.5 11.5L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const TerminalIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <rect x="1" y="2" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4 6L6.5 8L4 10M8 10H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

// Cursor SVG for remote users (Figma-style pointer)
const CursorIcon = ({ color }) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))' }}
    >
        <path
            d="M4 2L4 17L8.5 12.5L12 19L14 18L10.5 11.5L17 11.5L4 2Z"
            fill={color}
            stroke="white"
            strokeWidth="1.5"
            strokeLinejoin="round"
        />
    </svg>
);

function stringToColor(str) {
    const colors = [
        '#f87171', '#fb923c', '#fbbf24', '#a3e635', '#4ade80',
        '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa',
        '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6',
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

function getInitials(name) {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
}

// Remote cursor component
function RemoteCursor({ user }) {
    if (!user.mouse || user.mouse.x === null || user.mouse.y === null) {
        return null;
    }

    return (
        <div
            className="remote-cursor"
            style={{
                left: user.mouse.x,
                top: user.mouse.y,
                '--cursor-color': user.color,
            }}
        >
            <CursorIcon color={user.color} />
            <div
                className="remote-cursor-label"
                style={{ backgroundColor: user.color }}
            >
                {user.name}
            </div>
        </div>
    );
}

export default function EditorRoom() {
    const [yText, setYText] = useState(null);
    const [provider, setProvider] = useState(null);
    const [output, setOutput] = useState('');
    const [outputType, setOutputType] = useState('empty');
    const [isRunning, setIsRunning] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState('connecting');
    const [connectedUsers, setConnectedUsers] = useState([]);
    const [remoteCursors, setRemoteCursors] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });
    const [copied, setCopied] = useState(false);
    const [executionTime, setExecutionTime] = useState(null);
    const outputRef = useRef(null);
    const containerRef = useRef(null);
    const awarenessRef = useRef(null);

    useEffect(() => {
        const doc = new Y.Doc();
        const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:1234';
        const roomName = process.env.NEXT_PUBLIC_ROOM_NAME || 'mesh-room-1';
        const wsProvider = new WebsocketProvider(wsUrl, roomName, doc);

        awarenessRef.current = wsProvider.awareness;

        wsProvider.on('status', event => {
            setConnectionStatus(event.status);
        });

        // Track connected users and their mouse positions
        const updateUsers = () => {
            const states = wsProvider.awareness.getStates();
            const users = [];
            const cursors = [];

            states.forEach((state, clientId) => {
                if (state.user) {
                    const isCurrentUser = clientId === wsProvider.awareness.clientID;
                    users.push({
                        clientId,
                        ...state.user,
                        isCurrentUser
                    });

                    // Collect remote cursor positions
                    if (!isCurrentUser && state.mouse) {
                        cursors.push({
                            clientId,
                            name: state.user.name,
                            color: state.user.color,
                            mouse: state.mouse
                        });
                    }
                }
            });

            setConnectedUsers(users);
            setRemoteCursors(cursors);
        };

        wsProvider.awareness.on('change', updateUsers);

        const text = doc.getText('monaco');
        setYText(text);
        setProvider(wsProvider);

        const adjectives = ['Swift', 'Bright', 'Calm', 'Bold', 'Keen', 'Wise', 'Cool', 'Quick'];
        const nouns = ['Fox', 'Owl', 'Bear', 'Wolf', 'Hawk', 'Deer', 'Lion', 'Eagle'];
        const randomName = `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
        const userColor = stringToColor(randomName);
        const user = { name: randomName, color: userColor };
        setCurrentUser(user);
        wsProvider.awareness.setLocalStateField('user', user);

        return () => {
            wsProvider.awareness.off('change', updateUsers);
            wsProvider.destroy();
            doc.destroy();
        };
    }, []);

    // Track mouse movement and broadcast position
    useEffect(() => {
        if (!awarenessRef.current || !containerRef.current) return;

        let animationFrameId = null;
        let lastX = null;
        let lastY = null;

        const handleMouseMove = (e) => {
            // Get position relative to the container
            const rect = containerRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // Throttle updates using requestAnimationFrame
            if (animationFrameId) return;

            animationFrameId = requestAnimationFrame(() => {
                // Only update if position changed significantly (more than 2px)
                if (lastX === null || lastY === null ||
                    Math.abs(x - lastX) > 2 || Math.abs(y - lastY) > 2) {
                    lastX = x;
                    lastY = y;
                    awarenessRef.current.setLocalStateField('mouse', { x, y });
                }
                animationFrameId = null;
            });
        };

        const handleMouseLeave = () => {
            // Clear mouse position when leaving the container
            awarenessRef.current.setLocalStateField('mouse', { x: null, y: null });
            lastX = null;
            lastY = null;
        };

        const container = containerRef.current;
        container.addEventListener('mousemove', handleMouseMove);
        container.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            container.removeEventListener('mousemove', handleMouseMove);
            container.removeEventListener('mouseleave', handleMouseLeave);
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
        };
    }, [provider]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                runCode();
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                clearOutput();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [yText]);

    const runCode = useCallback(async () => {
        if (!yText || isRunning) return;
        setIsRunning(true);
        setOutput('');
        setOutputType('running');
        setExecutionTime(null);

        try {
            const code = yText.toString();
            if (!code.trim()) {
                setOutput('No code to execute');
                setOutputType('empty');
                setIsRunning(false);
                return;
            }

            const response = await fetch('/api/execute', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code }),
            });

            const data = await response.json();
            setExecutionTime(data.executionTime);

            if (data.error) {
                setOutput(data.error);
                setOutputType('error');
            } else {
                setOutput(data.output || 'Program completed with no output');
                setOutputType(data.output ? 'success' : 'empty');
            }
        } catch (err) {
            setOutput(`Connection error: ${err.message}`);
            setOutputType('error');
        } finally {
            setIsRunning(false);
            if (outputRef.current) {
                outputRef.current.scrollTop = outputRef.current.scrollHeight;
            }
        }
    }, [yText, isRunning]);

    const clearOutput = useCallback(() => {
        setOutput('');
        setOutputType('empty');
        setExecutionTime(null);
    }, []);

    const copyCode = useCallback(async () => {
        if (!yText) return;
        try {
            await navigator.clipboard.writeText(yText.toString());
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    }, [yText]);

    const handleCursorChange = useCallback((position) => {
        setCursorPosition(position);
    }, []);

    if (!yText || !provider) {
        return (
            <div className="loading-screen">
                <div className="logo-icon" style={{ width: 48, height: 48 }}>
                    <MeshIcon />
                </div>
                <span className="loading-logo">Mesh</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div className="spinner" />
                    <span className="loading-text">Connecting to collaborative session...</span>
                </div>
            </div>
        );
    }

    const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modKey = isMac ? '⌘' : 'Ctrl';

    return (
        <div ref={containerRef} className="mesh-container flex h-screen flex-col p-3 gap-3 animate-fadeIn">
            {/* Remote Cursors Overlay */}
            {remoteCursors.map((cursor) => (
                <RemoteCursor key={cursor.clientId} user={cursor} />
            ))}

            {/* Top Bar */}
            <header className="header">
                <div className="header-left">
                    <div className="logo">
                        <div className="logo-icon"><MeshIcon /></div>
                        <span className="logo-text">Mesh</span>
                    </div>

                    <div className="divider-vertical" />

                    <div className="connection-status">
                        <div className={`status-dot ${connectionStatus}`} />
                        <span>
                            {connectionStatus === 'connected' ? 'Live' :
                             connectionStatus === 'connecting' ? 'Connecting...' : 'Offline'}
                        </span>
                    </div>

                    {connectedUsers.length > 0 && (
                        <>
                            <div className="divider-vertical" />
                            <div className="avatar-stack">
                                {connectedUsers.slice(0, 5).map((user) => (
                                    <div
                                        key={user.clientId}
                                        className="avatar tooltip-wrapper"
                                        style={{ backgroundColor: user.color }}
                                    >
                                        {getInitials(user.name)}
                                        <div className="tooltip">{user.name}{user.isCurrentUser ? ' (you)' : ''}</div>
                                    </div>
                                ))}
                                {connectedUsers.length > 5 && (
                                    <div className="avatar" style={{ backgroundColor: 'var(--surface-hover)' }}>
                                        +{connectedUsers.length - 5}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                <div className="header-right">
                    <div className="hidden md:flex items-center gap-1 text-subtle text-xs mr-2">
                        <kbd className="kbd">{modKey}</kbd>
                        <span>+</span>
                        <kbd className="kbd">↵</kbd>
                    </div>

                    <button onClick={runCode} disabled={isRunning} className="btn btn-primary">
                        {isRunning ? (
                            <><div className="spinner" style={{ borderTopColor: 'white' }} />Running</>
                        ) : (
                            <><PlayIcon />Run</>
                        )}
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex gap-3 min-h-0">
                {/* Editor Panel */}
                <div className="flex-1 min-w-0 flex flex-col editor-panel">
                    {/* Editor Toolbar */}
                    <div className="editor-toolbar">
                        <div className="editor-toolbar-left">
                            <div className="editor-tab active">
                                <PythonIcon />
                                <span>main.py</span>
                            </div>
                        </div>
                        <div className="editor-toolbar-right">
                            <button
                                onClick={copyCode}
                                className="editor-toolbar-btn tooltip-wrapper"
                                title="Copy code"
                            >
                                {copied ? <CheckIcon /> : <CopyIcon />}
                                <span>{copied ? 'Copied!' : 'Copy'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Editor */}
                    <div className="editor-wrapper">
                        <CodeEditor
                            yText={yText}
                            provider={provider}
                            onCursorChange={handleCursorChange}
                        />
                    </div>

                    {/* Editor Footer */}
                    <div className="editor-footer">
                        <div className="editor-footer-left">
                            <span className="editor-footer-item">
                                <PythonIcon />
                                Python
                            </span>
                            <span className="editor-footer-divider" />
                            <span className="editor-footer-item">UTF-8</span>
                        </div>
                        <div className="editor-footer-right">
                            <span className="editor-footer-item">
                                Ln {cursorPosition.line}, Col {cursorPosition.column}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Output Panel */}
                <div className="w-80 lg:w-[420px] flex flex-col output-panel">
                    {/* Output Header */}
                    <div className="output-header">
                        <div className="output-header-left">
                            <TerminalIcon />
                            <span>Output</span>
                            {executionTime && (
                                <span className="output-time">{executionTime}ms</span>
                            )}
                        </div>
                        <div className="output-header-right">
                            {output && (
                                <button onClick={clearOutput} className="output-clear-btn" title="Clear">
                                    <ClearIcon />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Output Content */}
                    <div ref={outputRef} className={`flex-1 output-content output-${outputType}`}>
                        {outputType === 'running' ? (
                            <div className="output-running-state">
                                <div className="spinner" />
                                <span>Executing...</span>
                            </div>
                        ) : output ? (
                            <pre>{output}</pre>
                        ) : (
                            <div className="output-placeholder">
                                <TerminalIcon />
                                <span>Run your code to see output</span>
                                <div className="output-placeholder-hint">
                                    <kbd className="kbd">{modKey}</kbd>
                                    <span>+</span>
                                    <kbd className="kbd">↵</kbd>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Output Footer */}
                    <div className="output-footer">
                        <span>Python 3 Runtime</span>
                        <span className="output-footer-hint">
                            <kbd className="kbd">{modKey}</kbd>+<kbd className="kbd">K</kbd> clear
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
