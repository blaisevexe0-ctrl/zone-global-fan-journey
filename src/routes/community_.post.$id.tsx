import { createFileRoute } from '@tanstack/react-router';
import { PostDetail, postQuery } from '@/components/community/PostDetail';
import { communityQuery } from '@/lib/features';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/community_/post/$id')({
  head: () => meta('Community Post', 'Read a ZONÉ community post and join the conversation.'),
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(postQuery(params.id)),
      context.queryClient.ensureQueryData(communityQuery),
    ]);
  },
  component: CommunityPost,
});

function CommunityPost() {
  const { id } = Route.useParams();
  return <PostDetail id={id} />;
}