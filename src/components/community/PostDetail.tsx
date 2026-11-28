import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { getPost } from '@/lib/features.functions';
import { communityQuery, useMemberAction } from '@/lib/features';
import { useUser } from '@/lib/auth';
import { Container, Empty } from '@/components/site/ui';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { dateOnly } from '@/lib/format';
import { PostCard } from './Community';
import { toast } from 'sonner';
export const postQuery=(id:string)=>({queryKey:['post',id],queryFn:()=>getPost({data:{id}})});
export function PostDetail({id}:{id:string}){
 const {data}=useSuspenseQuery(postQuery(id));const feed=useSuspenseQuery(communityQuery).data;const user=useUser().data;const action=useMemberAction();const [text,setText]=useState('');const [reply,setReply]=useState<string|null>(null);
 const p=feed.posts.find(p=>p.id===id);
 if(!data.post)return <Container><Empty title="Post not found" action={<Link to="/community" className="underline">Community feed</Link>}/></Container>;
 return <Container className="max-w-3xl"><Link to="/community" className="text-sm text-muted-foreground">← Community</Link><div className="mt-6">{p&&<PostCard post={p}/>}</div><h2 className="mb-5 mt-8 text-lg font-semibold">Comments</h2><div className="space-y-4">{data.comments.map(c=><article key={c.id} className={`border-b border-border pb-4 ${c.parent_id?'ml-6 border-l pl-4':''}`}><p className="text-xs text-muted-foreground">{c.user_id===user?.id?'You':'ZONÉ Fan'} · {dateOnly(c.created_at)}{c.parent_id?' · Reply':''}</p><p className="mt-2 whitespace-pre-line break-words text-sm">{c.content}</p>{user&&<Button variant="link" size="sm" onClick={()=>setReply(c.id)}>Reply</Button>}</article>)}</div>{!data.comments.length&&<p className="text-sm text-muted-foreground">No comments yet.</p>}{user?<form className="mt-6 space-y-3" onSubmit={e=>{e.preventDefault();action.mutate({action:'comment',postId:id,content:text,...(reply?{parentId:reply}:{})},{onSuccess:()=>{setText('');setReply(null);toast.success('Comment posted.');}});}}>{reply&&<div className="flex items-center justify-between text-sm"><span>Replying to a comment</span><Button variant="ghost" size="sm" onClick={()=>setReply(null)}>Cancel reply</Button></div>}<Textarea aria-label="Comment" placeholder="Write a comment" required maxLength={5000} value={text} onChange={e=>setText(e.target.value)}/><Button type="submit" disabled={action.isPending||!text.trim()}>Post {reply?'reply':'comment'}</Button></form>:<p className="mt-6"><Link to="/auth" className="underline">Sign in to comment</Link></p>}</Container>;
}
