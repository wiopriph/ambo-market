import { serverSupabaseServiceRole } from '#supabase/server';
import { mapRowToPost } from '~~/server/utils/posts';
import { isUuid } from '~/utils/uuid';
import type { PostPageResponse, PostSeller } from '~/types/post';


export default defineEventHandler(async (event): Promise<PostPageResponse> => {
  const id = event.context.params!.id as string;

  if (!isUuid(id)) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  // service-role: клиентский доступ к profiles закрыт; телефон наружу
  // не отдаём (только hasContact), контакт - через /contact
  const client = serverSupabaseServiceRole(event);

  const { data: postRow, error: postError } = await client
    .from('post_with_author')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (postError) {
    throw createError({ statusCode: 500, statusMessage: postError.message });
  }

  if (!postRow) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found' });
  }

  const post = mapRowToPost(postRow);

  const user: PostSeller = {
    id: post.authorId,
    name: null,
    avatarUrl: null,
    createdAt: null,
    hasContact: false,
    activePostsCount: 0,
  };

  if (post.authorId) {
    const [{ data: profile, error: profileError }, { count: activeCount }] = await Promise.all([
      client
        .from('profiles')
        .select('display_name, avatar_url, phone, created_at')
        .eq('id', post.authorId)
        .maybeSingle(),
      client
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('author_id', post.authorId)
        .eq('status', 'open'),
    ]);

    if (profileError) {
      throw createError({ statusCode: 500, statusMessage: profileError.message });
    }

    if (profile) {
      user.name = profile.display_name ?? null;
      user.avatarUrl = profile.avatar_url ?? null;
      user.createdAt = profile.created_at ?? null;
      // факт наличия номера нужен UI, чтобы не показывать
      // "Mostrar contacto", ведущую в 404
      user.hasContact = !!profile.phone;
    }

    user.activePostsCount = activeCount ?? 0;
  }

  return { post, user };
});
