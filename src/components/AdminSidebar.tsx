import React from 'react';

export function AdminSidebar({ items, active, onSelect }: {
    items: { label: string; key: string }[];
    active: string;
    onSelect: (key: string) => void;
}) {
    return (
        <nav className="w-56 bg-white border-r min-h-screen flex flex-col py-6">
            <div className="px-6 pb-4 text-lg font-bold text-orange-600">Admin Panel</div>
            <ul className="flex-1 space-y-1">
                {items.map(item => (
                    <li key={item.key}>
                        <button
                            className={`w-full text-left px-6 py-2 rounded transition font-medium ${active === item.key ? 'bg-orange-100 text-orange-700' : 'hover:bg-orange-50 text-gray-700'}`}
                            onClick={() => onSelect(item.key)}
                        >
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>
        </nav>
    );
} 