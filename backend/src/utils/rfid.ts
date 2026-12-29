/**
 * Build normalized UID candidates so 4-byte Mifare cards work identically
 * across USB keyboard-wedge readers (10-digit LE/BE decimal) and Android Web NFC (colon hex).
 */
export function buildRfidCandidates(rawUid: string): string[] {
    const clean = rawUid.trim().toLowerCase();
    if (!clean) return [];
    const set = new Set<string>([clean]);

    const hexBytes = clean.split(/[:\-\s]+/).filter(Boolean);
    if (hexBytes.length >= 4 && hexBytes.every(b => /^[0-9a-f]{2}$/.test(b))) {
        set.add(hexBytes.join(':'));
        set.add(hexBytes.join(''));
        if (hexBytes.length === 4) {
            const leNum = parseInt([...hexBytes].reverse().join(''), 16);
            const beNum = parseInt(hexBytes.join(''), 16);
            set.add(String(leNum));
            set.add(String(leNum).padStart(10, '0'));
            set.add(String(beNum));
            set.add(String(beNum).padStart(10, '0'));
        }
    } else if (/^\d{1,10}$/.test(clean)) {
        const num = Number(clean);
        if (Number.isFinite(num) && num >= 0 && num <= 0xffffffff) {
            const hex8 = num.toString(16).padStart(8, '0');
            const pairs = hex8.match(/.{2}/g) || [];
            set.add(String(num));
            set.add(String(num).padStart(10, '0'));
            set.add(hex8);
            set.add(pairs.join(':'));
            set.add([...pairs].reverse().join(''));
            set.add([...pairs].reverse().join(':'));
        }
    }

    return Array.from(set);
}
