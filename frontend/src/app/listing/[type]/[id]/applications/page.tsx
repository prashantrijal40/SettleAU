"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useRouter } from 'next/navigation';
import { MessageCircle, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ListingApplications() {
    const params = useParams();
    const type = params.type as string;
    const id = params.id as string;
    const [applications, setApplications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        if (type !== 'job' && type !== 'room') {
            router.push('/profile');
            return;
        }

        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }

        const endpoint = type === 'job' 
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/applications/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/applications/`;

        axios.get(endpoint, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then(res => {
            setApplications(res.data);
            setLoading(false);
        })
        .catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, [id, type, router]);

    const handleStatusChange = (appId: number, status: string) => {
        const token = localStorage.getItem('access_token');
        const endpoint = type === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/applications/${appId}/status/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/room-applications/${appId}/status/`;

        axios.put(endpoint, { status }, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then(() => {
            setApplications(applications.map(app => app.id === appId ? { ...app, status } : app));
        })
        .catch(err => alert("Failed to update status"));
    };

    const slugify = (text: string) => {
        return text.toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[-\s]+/g, '-')
            .trim();
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400">Loading applications...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-6xl mx-auto">
                <Link href="/profile" className="inline-flex items-center text-indigo-600 hover:text-indigo-800 mb-6 font-bold transition">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
                </Link>
                
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-700 p-6 md:p-8 mb-8">
                    <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100">{type === 'job' ? 'Job' : 'Room'} Applications</h1>
                    <p className="text-gray-500 dark:text-slate-400 mt-2">Manage the candidates who applied to this listing.</p>
                </div>

                {applications.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-700 p-12 text-center shadow-sm">
                        <p className="text-gray-500 dark:text-slate-400 text-lg">No one has applied to this {type} yet.</p>
                    </div>
                ) : (
                    <>
                        {/* Desktop Table View */}
                        <div className="hidden md:block bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50 dark:bg-slate-950">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Candidate Name</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Applied On</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200">
                                    {applications.map(app => (
                                        <tr key={app.id} className="hover:bg-gray-50 dark:hover:bg-slate-800 transition">
                                            <td className="px-6 py-5 whitespace-nowrap">
                                                <div className="font-bold text-gray-900 dark:text-slate-100 text-lg">{app.applicant_name}</div>
                                                <div className="text-sm text-gray-500 dark:text-slate-400">{app.applicant_email}</div>
                                            </td>
                                            <td className="px-6 py-5 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400 font-medium">
                                                {new Date(app.applied_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-5 whitespace-nowrap">
                                                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${
                                                    app.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                                    app.status === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                                                    'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                    {app.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                {app.status === 'Pending' && (
                                                    <>
                                                        <button onClick={() => handleStatusChange(app.id, 'Approved')} className="text-emerald-600 hover:text-emerald-900 bg-emerald-50 px-3 py-2 rounded-lg transition border border-emerald-100 hover:bg-emerald-100 inline-flex items-center">
                                                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                                                        </button>
                                                        <button onClick={() => handleStatusChange(app.id, 'Rejected')} className="text-rose-600 hover:text-rose-900 bg-rose-50 px-3 py-2 rounded-lg transition border border-rose-100 hover:bg-rose-100 inline-flex items-center">
                                                            <XCircle className="w-4 h-4 mr-1" /> Reject
                                                        </button>
                                                    </>
                                                )}
                                                <Link href={`/chat/${slugify(app.listing_title)}--${type}_${id}_user_${app.applicant_id}`} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-2 rounded-lg transition border border-indigo-100 hover:bg-indigo-100 inline-flex items-center ml-2">
                                                    <MessageCircle className="w-4 h-4 mr-1" /> Chat
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-4">
                            {applications.map(app => (
                                <div key={app.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-700 p-5">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <div className="font-bold text-gray-900 dark:text-slate-100 text-lg">{app.applicant_name}</div>
                                            <div className="text-xs text-gray-500 dark:text-slate-400">{app.applicant_email}</div>
                                        </div>
                                        <span className={`px-2 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                                            app.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                            app.status === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                                            'bg-yellow-100 text-yellow-800'
                                        }`}>
                                            {app.status}
                                        </span>
                                    </div>
                                    
                                    <div className="flex items-center text-xs text-gray-400 dark:text-slate-500 mb-4">
                                        Applied on {new Date(app.applied_at).toLocaleDateString()}
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {app.status === 'Pending' && (
                                            <>
                                                <button onClick={() => handleStatusChange(app.id, 'Approved')} className="flex-1 text-emerald-600 bg-emerald-50 px-3 py-2.5 rounded-xl transition border border-emerald-100 font-bold text-sm flex items-center justify-center">
                                                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                                                </button>
                                                <button onClick={() => handleStatusChange(app.id, 'Rejected')} className="flex-1 text-rose-600 bg-rose-50 px-3 py-2.5 rounded-xl transition border border-rose-100 font-bold text-sm flex items-center justify-center">
                                                    <XCircle className="w-4 h-4 mr-1" /> Reject
                                                </button>
                                            </>
                                        )}
                                        <Link href={`/chat/${slugify(app.listing_title)}--${type}_${id}_user_${app.applicant_id}`} className="flex-1 text-indigo-600 bg-indigo-50 px-3 py-2.5 rounded-xl transition border border-indigo-100 font-bold text-sm flex items-center justify-center">
                                            <MessageCircle className="w-4 h-4 mr-1" /> Chat
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
