"use client";
import { useState, useRef } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function PostAd() {
    const [adCategory, setAdCategory] = useState('job');
    const [message, setMessage] = useState('');
    const [description, setDescription] = useState('');
    const formRef = useRef<HTMLFormElement>(null);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage('Submitting...');

        const token = localStorage.getItem('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
        };

        const endpoint = adCategory === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/`;

        if (!formRef.current) return;
        const formData = new FormData(formRef.current);
        formData.append('description', description); // Rich text value

        try {
            await axios.post(endpoint, formData, { headers });
            setMessage('Ad posted successfully! Profile created if missing.');
            setTimeout(() => router.push('/profile'), 1500);
            formRef.current.reset();
            setDescription('');
        } catch (err: any) {
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                alert('Your session has expired. Please log in again.');
                router.push('/login?redirect=/post');
                return;
            }
            setMessage(err.response?.data?.detail || 'Error posting ad');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 text-gray-900 font-sans">
            <div className="max-w-3xl w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
                <h1 className="text-3xl font-bold mb-6 text-indigo-900">Post an Ad</h1>

                <div className="flex bg-gray-100 p-1 rounded-lg mb-6">
                    <button
                        type="button"
                        className={`flex-1 py-2 rounded-md font-semibold transition ${adCategory === 'job' ? 'bg-white shadow text-indigo-700' : 'text-gray-500'}`}
                        onClick={() => setAdCategory('job')}
                    >
                        Post a Job
                    </button>
                    <button
                        type="button"
                        className={`flex-1 py-2 rounded-md font-semibold transition ${adCategory === 'room' ? 'bg-white shadow text-indigo-700' : 'text-gray-500'}`}
                        onClick={() => setAdCategory('room')}
                    >
                        Post a Room
                    </button>
                </div>

                <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Title</label>
                        <input name="title" required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Description (Rich Text)</label>
                        <div className="bg-white">
                            <ReactQuill theme="snow" value={description} onChange={setDescription} className="h-48 mb-12" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Location</label>
                        <input name="location" required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Cover Image</label>
                            <input type="file" name="cover_image" accept="image/*" className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Gallery Images (Multiple)</label>
                            <input type="file" name="images" multiple accept="image/*" className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                        </div>
                    </div>

                    {adCategory === 'job' ? (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Salary Range</label>
                                    <input name="salary_range" required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Job Type</label>
                                    <select name="job_type" className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200">
                                        <option value="FT">Full-time</option>
                                        <option value="PT">Part-time</option>
                                        <option value="CT">Contract</option>
                                        <option value="CS">Casual</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">Requirements</label>
                                <textarea name="requirements" required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" rows={3} />
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Price per Week</label>
                                    <input name="price_per_week" type="number" step="0.01" required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Room Type</label>
                                    <select name="room_type" className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200">
                                        <option value="ST">Studio</option>
                                        <option value="SH">Shared</option>
                                        <option value="PR">Private Room</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1">Amenities</label>
                                <input name="amenities" placeholder="WiFi, Parking, etc." required className="w-full p-2 border border-gray-300 rounded focus:ring focus:ring-indigo-200" />
                            </div>
                        </>
                    )}

                    <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition mt-6 shadow-md hover:shadow-lg">
                        Post {adCategory === 'job' ? 'Job' : 'Room'}
                    </button>
                    {message && <p className="mt-4 text-center text-sm font-medium text-indigo-700">{message}</p>}
                </form>
            </div>
        </div>
    );
}
