'use client';

import dynamic from 'next/dynamic';

// Dynamically import EditorRoom with no SSR to avoid window/document issues
const EditorRoom = dynamic(() => import('../components/EditorRoom'), {
    ssr: false,
    loading: () => (
        <div className="loading-screen">
            <div className="logo-icon" style={{ width: 48, height: 48 }}>
                <svg width="24" height="24" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="4" cy="4" r="2" fill="white" />
                    <circle cx="12" cy="4" r="2" fill="white" />
                    <circle cx="4" cy="12" r="2" fill="white" />
                    <circle cx="12" cy="12" r="2" fill="white" />
                    <path d="M4 6V10M12 6V10M6 4H10M6 12H10" stroke="white" strokeWidth="1.5" />
                </svg>
            </div>
            <span className="loading-logo">Mesh</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="spinner" />
                <span className="loading-text">Loading editor...</span>
            </div>
        </div>
    )
});

export default function Home() {
    return (
        <main className="min-h-screen bg-[var(--background)]">
            <EditorRoom />
        </main>
    );
}
