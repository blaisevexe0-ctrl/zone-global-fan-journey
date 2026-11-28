import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { getCommunity, getMember, memberAction } from './features.functions';
import { useUser } from './auth';
import { errMsg } from './db';
import type { MemberAction } from './feature-rules';
export const communityQuery = queryOptions({queryKey:['community'],queryFn:()=>getCommunity(),staleTime:30_000});
export function useMember(){ const user=useUser(); const fn=useServerFn(getMember); return useQuery({queryKey:['member',user.data?.id],queryFn:()=>fn(),enabled:!!user.data,staleTime:30_000}); }
export function useMemberAction(){ const fn=useServerFn(memberAction); const qc=useQueryClient(); return useMutation({mutationFn:(data:MemberAction)=>fn({data}),onSuccess:()=>{qc.invalidateQueries({queryKey:['member']});qc.invalidateQueries({queryKey:['community']});qc.invalidateQueries({queryKey:['post']});},onError:(e)=>toast.error(errMsg(e))}); }
