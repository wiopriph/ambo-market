import { getAuthErrorMessage } from '~/utils/authErrors';
import { rememberAuthRedirect } from '~/utils/authRedirect';


export type OAuthProvider = 'google' | 'facebook';

type AuthRequest = () => Promise<{ error: Error | null }>;

/** Действия Supabase Auth. Каждое возвращает true при успехе, текст ошибки попадает в errorMessage. */
export function useAuth() {
  const client = useSupabaseClient();

  const isPending = ref(false);
  const errorMessage = ref('');

  const run = async (request: AuthRequest): Promise<boolean> => {
    if (isPending.value) {
      return false;
    }

    isPending.value = true;
    errorMessage.value = '';

    try {
      const { error } = await request();

      if (error) {
        throw error;
      }

      return true;
    } catch (error) {
      errorMessage.value = getAuthErrorMessage(error);

      return false;
    } finally {
      isPending.value = false;
    }
  };

  const signInWithPassword = (email: string, password: string) =>
    run(() => client.auth.signInWithPassword({ email, password }));

  const signUpWithPassword = (email: string, password: string) =>
    run(() => client.auth.signUp({ email, password }));

  const signInWithProvider = (provider: OAuthProvider, redirectPath: string | null) => {
    rememberAuthRedirect(redirectPath);

    return run(() => client.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    }));
  };

  const sendPasswordReset = (email: string) =>
    run(() => client.auth.resetPasswordForEmail(email));

  const verifyRecoveryToken = (tokenHash: string) =>
    run(() => client.auth.verifyOtp({ 'token_hash': tokenHash, type: 'recovery' }));

  const updatePassword = (password: string) =>
    run(() => client.auth.updateUser({ password }));

  const signOut = () => run(() => client.auth.signOut());

  return {
    isPending,
    errorMessage,

    signInWithPassword,
    signUpWithPassword,
    signInWithProvider,
    sendPasswordReset,
    verifyRecoveryToken,
    updatePassword,
    signOut,
  };
}
