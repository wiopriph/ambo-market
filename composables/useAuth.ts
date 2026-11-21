export function useAuth() {
  const client = useSupabaseClient();
  const user = useSupabaseUser();

  const signUp = (email: string, password: string) =>
    client.auth.signUp({ email, password });

  const signIn = (email: string, password: string) =>
    client.auth.signInWithPassword({ email, password });

  const signOut = () => client.auth.signOut();

  const resetPassword = (email: string) =>
    client.auth.resetPasswordForEmail(email);

  const updateUser = (payload: {
    email?: string;
    password?: string;
    data?: Record<string, any>;
  }) => client.auth.updateUser(payload);

  const signInWithProvider = (provider: 'google' | 'facebook') =>
    client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
      },
    });

  return {
    user,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updateUser,
    signInWithProvider,
  };
}
