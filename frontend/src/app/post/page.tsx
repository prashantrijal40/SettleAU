"use client";
import { useState, useRef, ChangeEvent } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { UploadCloud, Image as ImageIcon, Briefcase, Home, MapPin, DollarSign, List, FileText, CheckCircle2, X } from 'lucide-react';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function PostAd() {
    const [adCategory, setAdCategory] = useState('job');
    const [message, setMessage] = useState('');
    const [description, setDescription] = useState('');
    
    // Image Preview State
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    
    // File State
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);

    const formRef = useRef<HTMLFormElement>(null);
    const router = useRouter();

    const handleCoverSelect = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            setCoverPreview(URL.createObjectURL(file));
        }
    };

    const handleGallerySelect = (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const newFiles = [...galleryFiles, ...files];
        setGalleryFiles(newFiles);
        setGalleryPreviews(newFiles.map(f => URL.createObjectURL(f)));
        // Reset input so same file can be selected again if needed
        e.target.value = '';
    };

    const removeGalleryFile = (index: number) => {
        const newFiles = [...galleryFiles];
        newFiles.splice(index, 1);
        setGalleryFiles(newFiles);
        
        const newPreviews = [...galleryPreviews];
        URL.revokeObjectURL(newPreviews[index]); // Free memory
        newPreviews.splice(index, 1);
        setGalleryPreviews(newPreviews);
    };

    const removeCoverFile = () => {
        setCoverFile(null);
        if (coverPreview) URL.revokeObjectURL(coverPreview);
        setCoverPreview(null);
    }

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
        
        // Append actual files
        if (coverFile) {
            formData.set('cover_image', coverFile);
        } else {
            formData.delete('cover_image');
        }
        
        // Remove the empty 'images' key from the original form input and add our state files
        formData.delete('images');
        galleryFiles.forEach(file => {
            formData.append('images', file);
        });

        try {
            await axios.post(endpoint, formData, { headers });
            setMessage('Ad posted successfully! Profile created if missing.');
            setTimeout(() => router.push('/profile'), 1500);
            formRef.current.reset();
            setDescription('');
            setCoverFile(null);
            setCoverPreview(null);
            setGalleryFiles([]);
            setGalleryPreviews([]);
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
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4 text-gray-900 font-sans">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-10">
                    <h1 className="text-4xl font-black text-indigo-900 mb-4 tracking-tight">Create a New Listing</h1>
                    <p className="text-gray-500 text-lg max-w-2xl mx-auto">Fill out the details below to publish your ad to our marketplace and reach thousands of users instantly.</p>
                </div>

                <div className="bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-gray-100 relative overflow-hidden">
                    {/* Decorative Background blob */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -z-10 opacity-50 transform translate-x-1/2 -translate-y-1/2"></div>
                    
                    <div className="flex bg-gray-100 p-1.5 rounded-2xl mb-10 shadow-inner">
                        <button
                            type="button"
                            className={`flex-1 py-3.5 rounded-xl font-bold flex justify-center items-center transition-all duration-300 ${adCategory === 'job' ? 'bg-white shadow-md text-indigo-700 scale-[1.02]' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}`}
                            onClick={() => setAdCategory('job')}
                        >
                            <Briefcase className="w-5 h-5 mr-2" /> Post a Job
                        </button>
                        <button
                            type="button"
                            className={`flex-1 py-3.5 rounded-xl font-bold flex justify-center items-center transition-all duration-300 ${adCategory === 'room' ? 'bg-white shadow-md text-emerald-700 scale-[1.02]' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}`}
                            onClick={() => setAdCategory('room')}
                        >
                            <Home className="w-5 h-5 mr-2" /> Post a Room
                        </button>
                    </div>

                    <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
                        <div className="space-y-6">
                            <h2 className="text-xl font-bold text-gray-800 border-b border-gray-100 pb-3 flex items-center">
                                <FileText className="w-5 h-5 mr-2 text-indigo-500" /> Basic Information
                            </h2>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Listing Title</label>
                                <input name="title" required placeholder={adCategory === 'job' ? "e.g. Senior Frontend Developer" : "e.g. Spacious Studio Apartment"} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
                                <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden pb-12 sm:pb-8">
                                    <ReactQuill theme="snow" value={description} onChange={setDescription} className="h-64 border-none" />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <input name="location" required placeholder="City, Suburb, or exact address" className="w-full p-4 pl-12 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6 pt-6">
                            <h2 className="text-xl font-bold text-gray-800 border-b border-gray-100 pb-3 flex items-center">
                                <ImageIcon className="w-5 h-5 mr-2 text-indigo-500" /> Media & Images
                            </h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Cover Image */}
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Cover Image</label>
                                    {!coverPreview ? (
                                        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-indigo-400 transition-all group">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <UploadCloud className="w-10 h-10 text-gray-400 group-hover:text-indigo-500 mb-3 transition-colors" />
                                                <p className="mb-2 text-sm text-gray-500 font-medium"><span className="font-bold text-indigo-600">Click to upload</span></p>
                                                <p className="text-xs text-gray-400">PNG, JPG, WEBP (Max. 5MB)</p>
                                            </div>
                                            <input type="file" accept="image/*" className="hidden" onChange={handleCoverSelect} />
                                        </label>
                                    ) : (
                                        <div className="relative w-full h-48 rounded-2xl overflow-hidden group shadow-md border border-gray-200">
                                            <img src={coverPreview} className="w-full h-full object-cover" alt="Cover Preview" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <button type="button" onClick={removeCoverFile} className="bg-rose-500 text-white p-2 rounded-full hover:bg-rose-600 transition-transform transform hover:scale-110 shadow-lg">
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Gallery Images */}
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Gallery Images</label>
                                    <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-indigo-400 transition-all group">
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                            <ImageIcon className="w-10 h-10 text-gray-400 group-hover:text-indigo-500 mb-3 transition-colors" />
                                            <p className="mb-2 text-sm text-gray-500 font-medium"><span className="font-bold text-indigo-600">Click to add</span> additional photos</p>
                                            <p className="text-xs text-gray-400">Add up to 5 photos to show more details</p>
                                        </div>
                                        <input type="file" multiple accept="image/*" className="hidden" onChange={handleGallerySelect} />
                                    </label>
                                </div>
                            </div>

                            {/* Gallery Previews Row */}
                            {galleryPreviews.length > 0 && (
                                <div className="mt-4">
                                    <p className="text-sm font-medium text-gray-500 mb-3">Gallery Previews ({galleryPreviews.length})</p>
                                    <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                                        {galleryPreviews.map((src, idx) => (
                                            <div key={idx} className="relative w-28 h-28 flex-shrink-0 rounded-xl overflow-hidden group shadow-sm border border-gray-200">
                                                <img src={src} className="w-full h-full object-cover" alt={`Gallery preview ${idx}`} />
                                                <button 
                                                    type="button" 
                                                    onClick={() => removeGalleryFile(idx)} 
                                                    className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-600 shadow-md"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-6 pt-6">
                            <h2 className="text-xl font-bold text-gray-800 border-b border-gray-100 pb-3 flex items-center">
                                <List className="w-5 h-5 mr-2 text-indigo-500" /> Specific Details
                            </h2>
                            
                            {adCategory === 'job' ? (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Salary Range</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                                <input name="salary_range" required placeholder="$50k - $70k or $25/hr" className="w-full p-4 pl-12 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Job Type</label>
                                            <select name="job_type" className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium text-gray-700 cursor-pointer">
                                                <option value="FT">Full-time</option>
                                                <option value="PT">Part-time</option>
                                                <option value="CT">Contract</option>
                                                <option value="CS">Casual</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Key Requirements</label>
                                        <textarea name="requirements" required placeholder="List the main skills or requirements for this role..." className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" rows={4} />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Price per Week ($)</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                                <input name="price_per_week" type="number" step="0.01" required placeholder="e.g. 250" className="w-full p-4 pl-12 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Room Type</label>
                                            <select name="room_type" className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium text-gray-700 cursor-pointer">
                                                <option value="ST">Studio</option>
                                                <option value="SH">Shared Room</option>
                                                <option value="PR">Private Room</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Included Amenities</label>
                                        <input name="amenities" placeholder="e.g. Fast WiFi, Gym access, Off-street parking" required className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium placeholder-gray-400" />
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="pt-6">
                            <button type="submit" className={`w-full text-white font-black py-5 px-6 rounded-2xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-1 flex items-center justify-center text-lg ${adCategory === 'job' ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30' : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30'}`}>
                                <CheckCircle2 className="w-6 h-6 mr-2" />
                                Publish {adCategory === 'job' ? 'Job Listing' : 'Room Listing'}
                            </button>
                        </div>
                        
                        {message && (
                            <div className="mt-6 text-center">
                                <p className={`inline-flex items-center px-6 py-3 rounded-xl font-bold text-sm ${message.includes('success') ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'}`}>
                                    {message.includes('success') ? <CheckCircle2 className="w-4 h-4 mr-2" /> : null}
                                    {message}
                                </p>
                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}
