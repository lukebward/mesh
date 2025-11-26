'use client';

import React, { useEffect, useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { MonacoBinding } from 'y-monaco';

// Custom theme definition for Monaco
const meshDarkTheme = {
    base: 'vs-dark',
    inherit: true,
    rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c084fc' },
        { token: 'keyword.control', foreground: 'c084fc' },
        { token: 'string', foreground: '34d399' },
        { token: 'string.quoted', foreground: '34d399' },
        { token: 'number', foreground: 'fbbf24' },
        { token: 'number.float', foreground: 'fbbf24' },
        { token: 'type', foreground: '60a5fa' },
        { token: 'type.identifier', foreground: '60a5fa' },
        { token: 'function', foreground: '818cf8' },
        { token: 'variable', foreground: 'f9fafb' },
        { token: 'variable.predefined', foreground: '60a5fa' },
        { token: 'operator', foreground: 'f472b6' },
        { token: 'delimiter', foreground: 'a1a1aa' },
        { token: 'delimiter.bracket', foreground: 'a1a1aa' },
        { token: 'constant', foreground: 'fb923c' },
        { token: 'support.function', foreground: '22d3ee' },
    ],
    colors: {
        'editor.background': '#0c0c0e',
        'editor.foreground': '#f4f4f5',
        'editor.lineHighlightBackground': '#18181b',
        'editor.lineHighlightBorder': '#27272a',
        'editor.selectionBackground': '#6366f140',
        'editor.inactiveSelectionBackground': '#6366f120',
        'editorCursor.foreground': '#a78bfa',
        'editorCursor.background': '#0c0c0e',
        'editorLineNumber.foreground': '#3f3f46',
        'editorLineNumber.activeForeground': '#a1a1aa',
        'editorIndentGuide.background': '#27272a40',
        'editorIndentGuide.activeBackground': '#3f3f4680',
        'editor.selectionHighlightBackground': '#6366f120',
        'editorBracketMatch.background': '#6366f130',
        'editorBracketMatch.border': '#6366f180',
        'editorBracketHighlight.foreground1': '#fbbf24',
        'editorBracketHighlight.foreground2': '#a78bfa',
        'editorBracketHighlight.foreground3': '#22d3ee',
        'editorBracketHighlight.foreground4': '#f472b6',
        'editorGutter.background': '#0c0c0e',
        'editorWidget.background': '#18181b',
        'editorWidget.border': '#27272a',
        'editorSuggestWidget.background': '#18181b',
        'editorSuggestWidget.border': '#27272a',
        'editorSuggestWidget.selectedBackground': '#27272a',
        'editorSuggestWidget.highlightForeground': '#a78bfa',
        'editorHoverWidget.background': '#18181b',
        'editorHoverWidget.border': '#27272a',
        'scrollbar.shadow': '#00000000',
        'scrollbarSlider.background': '#3f3f4660',
        'scrollbarSlider.hoverBackground': '#52525b80',
        'scrollbarSlider.activeBackground': '#71717a80',
    }
};

// Generate cursor styles for remote users
function generateCursorStyles(users) {
    return users.map(user => `
        .yRemoteSelection-${user.clientId} {
            background-color: ${user.color}30 !important;
        }
        .yRemoteSelectionHead-${user.clientId} {
            position: absolute;
            border-left: 2px solid ${user.color};
            border-top: 2px solid ${user.color};
            border-bottom: 2px solid ${user.color};
            height: 100%;
            box-sizing: border-box;
        }
        .yRemoteSelectionHead-${user.clientId}::after {
            content: "${user.name}";
            position: absolute;
            top: -18px;
            left: -2px;
            padding: 2px 6px;
            background: ${user.color};
            color: white;
            font-size: 10px;
            font-weight: 600;
            font-family: 'Inter', -apple-system, sans-serif;
            border-radius: 3px 3px 3px 0;
            white-space: nowrap;
            pointer-events: none;
            z-index: 1000;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            animation: cursorFadeIn 0.15s ease-out;
        }
    `).join('\n');
}

export default function CodeEditor({ yText, provider, onCursorChange }) {
    const editorRef = useRef(null);
    const monacoRef = useRef(null);
    const styleRef = useRef(null);
    const [editorLoaded, setEditorLoaded] = useState(false);

    function handleEditorWillMount(monaco) {
        monaco.editor.defineTheme('mesh-dark', meshDarkTheme);
        monacoRef.current = monaco;
    }

    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;
        monacoRef.current = monaco;
        setEditorLoaded(true);

        // Track cursor position changes
        editor.onDidChangeCursorPosition((e) => {
            if (onCursorChange) {
                onCursorChange({
                    line: e.position.lineNumber,
                    column: e.position.column
                });
            }
        });

        // Focus the editor after a short delay
        setTimeout(() => editor.focus(), 100);
    }

    // Update cursor styles when awareness changes
    useEffect(() => {
        if (!provider) return;

        // Create style element for dynamic cursor styles
        if (!styleRef.current) {
            styleRef.current = document.createElement('style');
            styleRef.current.id = 'yjs-cursor-styles';
            document.head.appendChild(styleRef.current);
        }

        const updateCursorStyles = () => {
            const states = provider.awareness.getStates();
            const users = [];

            states.forEach((state, clientId) => {
                // Don't style our own cursor
                if (clientId !== provider.awareness.clientID && state.user) {
                    users.push({
                        clientId,
                        name: state.user.name || 'Anonymous',
                        color: state.user.color || '#6366f1'
                    });
                }
            });

            if (styleRef.current) {
                styleRef.current.textContent = generateCursorStyles(users);
            }
        };

        // Initial update
        updateCursorStyles();

        // Listen for awareness changes
        provider.awareness.on('change', updateCursorStyles);

        return () => {
            provider.awareness.off('change', updateCursorStyles);
        };
    }, [provider]);

    // Cleanup style element on unmount
    useEffect(() => {
        return () => {
            if (styleRef.current && styleRef.current.parentNode) {
                styleRef.current.parentNode.removeChild(styleRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!editorLoaded || !yText || !provider || !editorRef.current) {
            return;
        }

        const editor = editorRef.current;
        const model = editor.getModel();

        const binding = new MonacoBinding(
            yText,
            model,
            new Set([editor]),
            provider.awareness
        );

        return () => {
            binding.destroy();
        };
    }, [editorLoaded, yText, provider]);

    return (
        <div className="editor-container">
            <Editor
                width="100%"
                height="100%"
                defaultLanguage="python"
                theme="mesh-dark"
                beforeMount={handleEditorWillMount}
                onMount={handleEditorDidMount}
                loading={
                    <div className="editor-loading">
                        <div className="spinner" />
                        <span>Loading editor...</span>
                    </div>
                }
                options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineHeight: 22,
                    fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace",
                    fontLigatures: true,
                    fontWeight: '400',
                    letterSpacing: 0.5,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    padding: { top: 16, bottom: 16 },
                    lineNumbers: 'on',
                    lineNumbersMinChars: 4,
                    glyphMargin: false,
                    folding: true,
                    foldingHighlight: true,
                    renderLineHighlight: 'all',
                    renderLineHighlightOnlyWhenFocus: false,
                    cursorBlinking: 'smooth',
                    cursorSmoothCaretAnimation: 'on',
                    cursorStyle: 'line',
                    cursorWidth: 2,
                    smoothScrolling: true,
                    mouseWheelScrollSensitivity: 1,
                    bracketPairColorization: { enabled: true, independentColorPoolPerBracketType: true },
                    guides: {
                        indentation: true,
                        bracketPairs: true,
                        bracketPairsHorizontal: true,
                        highlightActiveBracketPair: true,
                        highlightActiveIndentation: true,
                    },
                    scrollbar: {
                        vertical: 'auto',
                        horizontal: 'auto',
                        verticalScrollbarSize: 10,
                        horizontalScrollbarSize: 10,
                        useShadows: false,
                        verticalHasArrows: false,
                        horizontalHasArrows: false,
                    },
                    overviewRulerBorder: false,
                    overviewRulerLanes: 0,
                    hideCursorInOverviewRuler: true,
                    renderWhitespace: 'selection',
                    tabSize: 4,
                    insertSpaces: true,
                    wordWrap: 'off',
                    contextmenu: true,
                    quickSuggestions: {
                        other: true,
                        comments: false,
                        strings: false
                    },
                    suggestOnTriggerCharacters: true,
                    acceptSuggestionOnEnter: 'on',
                    tabCompletion: 'on',
                    formatOnPaste: false,
                    formatOnType: false,
                    autoIndent: 'full',
                    matchBrackets: 'always',
                    links: true,
                    colorDecorators: true,
                    stickyScroll: { enabled: false },
                    inlineSuggest: { enabled: true },
                }}
            />
        </div>
    );
}
