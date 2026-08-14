import { useEffect } from 'react';
import { useAppDispatch } from '@/app/hooks';
import { setUser, clearUser, setInitializing } from '@/features/auth/authSlice';
import { getCurrentUser } from '@/features/auth/authService';

export function useAuthListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const user = await getCurrentUser();
      if (!cancelled) {
        if (user) {
          dispatch(setUser(user));
        } else {
          dispatch(clearUser());
        }
        dispatch(setInitializing(false));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dispatch]);
}
