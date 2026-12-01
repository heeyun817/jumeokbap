import { describe, expect, it } from 'vitest';
import { backupName, expiredBackups, packBackup, unpackBackup } from './backups';

describe('backups', () => {
  it('names a backup by its date', () => {
    expect(backupName('2026-12-07')).toBe('products-2026-12-07.json.gz');
  });

  it('removes only backups older than eight weeks and leaves other files', () => {
    const names = ['products-2026-10-04.json.gz', 'products-2026-10-12.json.gz', 'products-2026-12-06.json.gz', 'notes.txt'];
    expect(expiredBackups(names, '2026-12-07')).toEqual(['products-2026-10-04.json.gz']);
    expect(expiredBackups(names, '2026-12-07', 7)).toEqual(['products-2026-10-04.json.gz', 'products-2026-10-12.json.gz']);
  });

  it('packs and unpacks rows unchanged', () => {
    const backup = { createdAt: '2026-12-07T00:00:00.000Z', table: 'products' as const, rows: [{ id: 'a', stores: ['cu'], kcal: '120.5', hidden: false }] };
    expect(unpackBackup(packBackup(backup))).toEqual(backup);
  });

  it('refuses a file that is not a products backup', () => {
    expect(() => unpackBackup(packBackup({ createdAt: '', table: 'other', rows: [] } as never))).toThrow();
  });
});
