import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  smiles: string;
  drugName: string;
}

export default function MoleculeViewer({ smiles, drugName }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!smiles || !containerRef.current) return;

    // Simple 2D structure renderer using SVG
    // In production, you'd use RDKit.js or a proper chem renderer
    const svg = generateMoleculeSVG(smiles);
    if (svg) {
      containerRef.current.innerHTML = svg;
      setError('');
    } else {
      setError('Unable to render molecular structure');
    }
  }, [smiles]);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
      <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">{drugName} — Structure</h4>
      <p className="text-xs text-gray-500 mb-3 font-mono break-all">{smiles}</p>
      {error ? (
        <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      ) : (
        <div ref={containerRef} className="flex justify-center bg-gray-50 dark:bg-gray-900 rounded-lg p-4" />
      )}
    </div>
  );
}

// Simple ring-based visualizer for SMILES strings
// Creates an abstract structural representation with hex rings
function generateMoleculeSVG(smiles: string): string {
  try {
    const ringCount = (smiles.match(/\d/g) || []).length / 2;
    const hasRing = ringCount > 0;
    const atomCount = smiles.replace(/[\d=+\-\[\]()]/g, '').replace(/Cl|Br/g, 'X').length;

    const w = 280;
    const h = 180;
    const cx = w / 2;
    const cy = h / 2;

    let elements = '';

    if (hasRing) {
      // Draw benzene-like rings
      const ringR = 30;
      for (let r = 0; r < Math.min(ringCount, 3); r++) {
        const offsetX = r * 40;
        const offsetY = r % 2 === 0 ? -10 : 10;
        let ringPoints = '';
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = cx + offsetX + ringR * Math.cos(angle);
          const py = cy + offsetY + ringR * Math.sin(angle);
          ringPoints += `${px},${py} `;
        }
        elements += `<polygon points="${ringPoints.trim()}" fill="none" stroke="${'#1e3a5f'}" stroke-width="2"/>`;
        // Inner double bond
        const innerR = ringR * 0.6;
        let innerPoints = '';
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = cx + offsetX + innerR * Math.cos(angle);
          const py = cy + offsetY + innerR * Math.sin(angle);
          innerPoints += `${px},${py} `;
        }
        elements += `<polygon points="${innerPoints.trim()}" fill="none" stroke="${'#0d9488'}" stroke-width="1.5" opacity="0.6"/>`;
      }
    } else {
      // Draw a chain-like structure
      const chainLen = Math.min(atomCount, 20);
      let prevX = cx - chainLen * 12;
      let prevY = cy;
      for (let i = 0; i < chainLen; i++) {
        const nextX = prevX + 20;
        const nextY = cy + (i % 2 === 0 ? -15 : 15);
        elements += `<line x1="${prevX}" y1="${prevY}" x2="${nextX}" y2="${nextY}" stroke="#1e3a5f" stroke-width="2"/>`;
        // Atom label
        if (i % 3 === 0 || i === chainLen - 1) {
          elements += `<circle cx="${nextX}" cy="${nextY}" r="3" fill="#0d9488"/>`;
        }
        prevX = nextX;
        prevY = nextY;
      }
    }

    // Highlight functional groups
    if (smiles.includes('O')) {
      elements += `<text x="${cx + 60}" y="${cy - 20}" fill="#ef4444" font-size="12" font-weight="bold">O</text>`;
    }
    if (smiles.includes('N')) {
      elements += `<text x="${cx - 80}" y="${cy - 20}" fill="#3b82f6" font-size="12" font-weight="bold">N</text>`;
    }

    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${elements}</svg>`;
  } catch {
    return '';
  }
}
