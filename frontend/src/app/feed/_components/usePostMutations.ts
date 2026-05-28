"use client";
import { useCallback } from 'react';
import axios from 'axios';
import { authHeaders } from './feed-helpers';
import type { FeedPost, FeedReaction, FeedComment } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

export interface PostMutations {
    toggleReaction: (post: FeedPost, reaction: FeedReaction) => Promise<{
        liked: boolean; my_reaction: FeedReaction | null; likes_count: number;
    } | null>;
    loadComments: (postId: number) => Promise<FeedComment[]>;
    submitComment: (postId: number, content: string) => Promise<FeedComment | null>;
    deleteComment: (commentId: number) => Promise<boolean>;
    editPost: (postId: number, content: string) => Promise<FeedPost | null>;
    deletePost: (postId: number) => Promise<boolean>;
    hidePost: (postId: number) => Promise<boolean>;
    togglePin: (postId: number) => Promise<{ is_pinned: boolean } | null>;
    toggleAnswered: (postId: number, answered: boolean) => Promise<FeedPost | null>;
    saveAdminNote: (postId: number, note: string) => Promise<FeedPost | null>;
    toggleBookmark: (postId: number, currentlySaved: boolean) => Promise<boolean>;
    reportPost: (postId: number, reason: string) => Promise<boolean>;
}

export function usePostMutations(): PostMutations {
    const toggleReaction = useCallback(async (post: FeedPost, reaction: FeedReaction) => {
        try {
            const res = await axios.post(
                `${API}/api/feed/${post.id}/like/`,
                { reaction_type: reaction },
                { headers: authHeaders() },
            );
            return res.data;
        } catch {
            return null;
        }
    }, []);

    const loadComments = useCallback(async (postId: number) => {
        try {
            const res = await axios.get(`${API}/api/feed/${postId}/comments/`, { headers: authHeaders() });
            return res.data as FeedComment[];
        } catch {
            return [];
        }
    }, []);

    const submitComment = useCallback(async (postId: number, content: string) => {
        try {
            const res = await axios.post(
                `${API}/api/feed/${postId}/comments/`,
                { content },
                { headers: authHeaders() },
            );
            return res.data as FeedComment;
        } catch {
            return null;
        }
    }, []);

    const deleteComment = useCallback(async (commentId: number) => {
        try {
            await axios.delete(`${API}/api/feed/comments/${commentId}/`, { headers: authHeaders() });
            return true;
        } catch {
            return false;
        }
    }, []);

    const editPost = useCallback(async (postId: number, content: string) => {
        try {
            const res = await axios.put(
                `${API}/api/feed/${postId}/`,
                { content },
                { headers: authHeaders() },
            );
            return res.data as FeedPost;
        } catch {
            return null;
        }
    }, []);

    const deletePost = useCallback(async (postId: number) => {
        try {
            await axios.delete(`${API}/api/feed/${postId}/`, { headers: authHeaders() });
            return true;
        } catch {
            return false;
        }
    }, []);

    const hidePost = useCallback(async (postId: number) => {
        try {
            await axios.patch(
                `${API}/api/feed/${postId}/`,
                { is_hidden: true },
                { headers: authHeaders() },
            );
            return true;
        } catch {
            return false;
        }
    }, []);

    const togglePin = useCallback(async (postId: number) => {
        try {
            const res = await axios.post(`${API}/api/feed/${postId}/pin/`, {}, { headers: authHeaders() });
            return res.data;
        } catch {
            return null;
        }
    }, []);

    const toggleAnswered = useCallback(async (postId: number, answered: boolean) => {
        try {
            const res = await axios.patch(
                `${API}/api/feed/${postId}/`,
                { answered },
                { headers: authHeaders() },
            );
            return res.data as FeedPost;
        } catch {
            return null;
        }
    }, []);

    const saveAdminNote = useCallback(async (postId: number, note: string) => {
        try {
            const res = await axios.patch(
                `${API}/api/feed/${postId}/`,
                { admin_note: note },
                { headers: authHeaders() },
            );
            return res.data as FeedPost;
        } catch {
            return null;
        }
    }, []);

    const toggleBookmark = useCallback(async (postId: number, currentlySaved: boolean) => {
        try {
            if (currentlySaved) {
                await axios.delete(`${API}/api/feed/${postId}/bookmark/`, { headers: authHeaders() });
                return false;
            }
            await axios.post(`${API}/api/feed/${postId}/bookmark/`, {}, { headers: authHeaders() });
            return true;
        } catch {
            return currentlySaved;
        }
    }, []);

    const reportPost = useCallback(async (postId: number, reason: string) => {
        try {
            await axios.post(`${API}/api/feed/${postId}/report/`, { reason }, { headers: authHeaders() });
            return true;
        } catch {
            return false;
        }
    }, []);

    return {
        toggleReaction, loadComments, submitComment, deleteComment, editPost,
        deletePost, hidePost, togglePin, toggleAnswered, saveAdminNote,
        toggleBookmark, reportPost,
    };
}
