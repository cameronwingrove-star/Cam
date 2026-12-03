import { collection, onSnapshot, query, orderBy, limit, Unsubscribe } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { mobileNotifications } from './mobileNotifications';

let activeUnsubscribe: Unsubscribe | null = null;

export const initNotificationListener = () => {
  if (activeUnsubscribe) {
    try {
      activeUnsubscribe();
    } catch {}
    activeUnsubscribe = null;
  }

  if (!auth.currentUser) return;

  const notifPath = `users/${auth.currentUser.uid}/notifications`;
  const q = query(
    collection(db, 'users', auth.currentUser.uid, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(10)
  );

  let isInitialSnapshot = true;

  activeUnsubscribe = onSnapshot(
    q,
    (snapshot) => {
      // Suppress burst on initial load: historical unread items should NOT fire sirens/chimes all at once
      if (isInitialSnapshot) {
        isInitialSnapshot = false;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        const data = change.doc.data();
        if (change.type === 'added' && data.status === 'unread') {
          const createdAt = new Date(data.createdAt).getTime();
          // Only display newly arrived notifications created within the last 30 seconds
          if (Date.now() - createdAt < 30000) {
            mobileNotifications.localDisplay(
              data.title,
              data.body,
              '/icon-192.png',
              data.tag,
              undefined,
              change.doc.id
            );
          }
        }
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, notifPath);
    }
  );

  return activeUnsubscribe;
};
