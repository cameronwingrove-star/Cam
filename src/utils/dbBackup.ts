import { openDB } from 'idb';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const DB_NAME = 'synergyBackupDB';
const STORE_NAME = 'state-backups';

export async function performBackup(userId: string, state: unknown) {
  try {
    // 1. IndexedDB Backup
    const idb = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE_NAME);
      },
    });
    await idb.put(STORE_NAME, state, 'latest-backup');

    // 2. Secondary Firestore Backup
    const backupRef = doc(db, 'users', userId, 'data', 'appStateBackup');
    await setDoc(backupRef, {
      userId,
      stateJson: JSON.stringify(state),
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    
    console.log('Periodic state backup completed successfully.');
  } catch (err) {
    console.error('Periodic backup failed:', err);
    throw err;
  }
}
