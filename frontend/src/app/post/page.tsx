"use client";
import { useState, useRef, ChangeEvent, useEffect, Suspense } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { UploadCloud, Image as ImageIcon, Briefcase, Home, MapPin, DollarSign, List, FileText, CheckCircle2, X, Loader2 } from 'lucide-react';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

function PostAdContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const editId = searchParams.get('edit');
    const editType = searchParams.get('type');
    const isEdit = !!editId;

    const [adCategory, setAdCategory] = useState(editType || 'job');
    const [message, setMessage] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(isEdit);
    
    // Simple field states for edit mode
    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [salaryRange, setSalaryRange] = useState('');
    const [jobType, setJobType] = useState('FT');
    const [requirements, setRequirements] = useState('');
    const [pricePerWeek, setPricePerWeek] = useState('');
    const [roomType, setRoomType] = useState('PR');
    const [amenities, setAmenities] = useState('');

    // Image Preview State
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    
    // File State
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);

    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (isEdit && editId && editType) {
            const token = localStorage.getItem('access_token');
            const endpoint = editType === 'job'
                ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${editId}/`
                : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${editId}/`;

            axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    const data = res.data;
                    setTitle(data.title);
                    setLocation(data.location);
                    setDescription(data.description);
                    setAdCategory(editType);
                    
                    if (editType === 'job') {
                        setSalaryRange(data.salary_range);
                        setJobType(data.job_type);
                        setRequirements(data.requirements);
                    } else {
                        setPricePerWeek(data.price_per_week);
                        setRoomType(data.room_type);
                        setAmenities(data.amenities);
                    }

                    if (data.cover_image) {
                        let coverUrl = data.cover_image.startsWith('http') ? data.cover_image : `${process.env.NEXT_PUBLIC_API_URL}${data.cover_image}`;
                        if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://') && coverUrl.startsWith('http://')) {
                            coverUrl = coverUrl.replace('http://', 'https://');
                        }
                        setCoverPreview(coverUrl);
                    }
                    if (data.gallery) {
                        let galleryUrls = data.gallery;
                        if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://')) {
                            galleryUrls = galleryUrls.map((url: string) => url.startsWith('http://') ? url.replace('http://', 'https://') : url);
                        }
                        setGalleryPreviews(galleryUrls);
                    }
                    setLoading(false);
                })
                .catch(err => {
                    console.error(err);
                    setMessage('Error loading listing data');
                    setLoading(false);
                });
        }
    }, [isEdit, editId, editType]);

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
        // Combine new local previews with existing remote previews if any
        const newLocalPreviews = files.map(f => URL.createObjectURL(f));
        setGalleryPreviews(prev => [...prev, ...newLocalPreviews]);
        e.target.value = '';
    };

    const removeGalleryFile = (index: number) => {
        // This logic is a bit more complex if we have mixed remote/local previews
        // For simplicity in this edit mode, we'll just handle local files added during this session
        // If it's a remote image, we'd need a backend call to remove it from the gallery
        const newPreviews = [...galleryPreviews];
        newPreviews.splice(index, 1);
        setGalleryPreviews(newPreviews);
        
        // Also update local files state
        const localIdx = index - (galleryPreviews.length - galleryFiles.length);
        if (localIdx >= 0) {
            const newFiles = [...galleryFiles];
            newFiles.splice(localIdx, 1);
            setGalleryFiles(newFiles);
        }
    };

    const removeCoverFile = () => {
        setCoverFile(null);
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

        let endpoint = adCategory === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/`;
        
        if (isEdit) {
            endpoint += `${editId}/`;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('location', location);
        formData.append('description', description);
        
        if (adCategory === 'job') {
            formData.append('salary_range', salaryRange);
            formData.append('job_type', jobType);
            formData.append('requirements', requirements);
        } else {
            formData.append('price_per_week', pricePerWeek);
            formData.append('room_type', roomType);
            formData.append('amenities', amenities);
        }
        
        if (coverFile) {
            formData.append('cover_image', coverFile);
        } else if (isEdit && !coverPreview) {
            // Explicitly signal to clear the image
            formData.append('cover_image', '');
        }
        
        galleryFiles.forEach(file => {
            formData.append('images', file);
        });

        try {
            if (isEdit) {
                await axios.patch(endpoint, formData, { headers });
                setMessage('Ad updated successfully!');
            } else {
                await axios.post(endpoint, formData, { headers });
                setMessage('Ad posted successfully!');
            }
            setTimeout(() => router.push('/profile'), 1500);
        } catch (err: any) {
            setMessage(err.response?.data?.detail || 'Error saving ad');
        }
    };

    if (loading) return <div className="min-h-screen flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold bg-gray-50 dark:bg-slate-950"><Loader2 className="w-10 h-10 animate-spin mb-4" /> Loading Listing Details...</div>;

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 py-6 md:py-12 px-4 text-gray-900 dark:text-slate-100 font-sans">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-6 md:mb-10">
                    <h1 className="text-2xl md:text-4xl font-black text-indigo-900 dark:text-indigo-300 mb-3 md:mb-4 tracking-tight">
                        {isEdit ? 'Edit Your Listing' : 'Create a New Listing'}
                    </h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm md:text-lg max-w-2xl mx-auto">
                        {isEdit ? 'Update the details below to refresh your listing on SettleAU.' : 'Fill out the details below to publish your ad to our marketplace.'}
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 sm:p-8 md:p-10 rounded-2xl md:rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 dark:bg-indigo-900/20 rounded-full blur-3xl -z-10 opacity-50 transform translate-x-1/2 -translate-y-1/2"></div>

                    {!isEdit && (
                        <div className="flex bg-gray-100 dark:bg-slate-800 p-1 md:p-1.5 rounded-2xl mb-8 md:mb-10 shadow-inner overflow-hidden">
                            <button
                                type="button"
                                className={`flex-1 py-3 md:py-3.5 rounded-xl font-bold flex justify-center items-center transition-all duration-300 text-xs md:text-base ${adCategory === 'job' ? 'bg-white dark:bg-slate-900 shadow-md text-indigo-700 dark:text-indigo-300 scale-[1.02]' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
                                onClick={() => setAdCategory('job')}
                            >
                                <Briefcase className="w-4 h-4 md:w-5 md:h-5 mr-1.5 md:mr-2" /> <span className="hidden xs:inline">Post a</span> Job
                            </button>
                            <button
                                type="button"
                                className={`flex-1 py-3 md:py-3.5 rounded-xl font-bold flex justify-center items-center transition-all duration-300 text-xs md:text-base ${adCategory === 'room' ? 'bg-white dark:bg-slate-900 shadow-md text-emerald-700 dark:text-emerald-300 scale-[1.02]' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
                                onClick={() => setAdCategory('room')}
                            >
                                <Home className="w-4 h-4 md:w-5 md:h-5 mr-1.5 md:mr-2" /> <span className="hidden xs:inline">Post a</span> Room
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6 md:space-y-8">
                        <div className="space-y-4 md:space-y-6">
                            <h2 className="text-lg md:text-xl font-bold text-gray-800 dark:text-slate-200 border-b border-gray-100 dark:border-slate-800 pb-3 flex items-center">
                                <FileText className="w-5 h-5 mr-2 text-indigo-500" /> Basic Information
                            </h2>
                            
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Listing Title</label>
                                <input 
                                    value={title} 
                                    onChange={e => setTitle(e.target.value)} 
                                    required 
                                    placeholder={adCategory === 'job' ? "e.g. Senior Frontend Developer" : "e.g. Spacious Studio Apartment"} 
                                    className="w-full p-3.5 md:p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium text-sm md:text-base" 
                                />
                            </div>
                            
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Description</label>
                                <div className="bg-gray-50 dark:bg-slate-950 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                    <ReactQuill theme="snow" value={description} onChange={setDescription} className="h-48 md:h-64 border-none mb-10 md:mb-12" />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Location</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5" />
                                    <input 
                                        value={location} 
                                        onChange={e => setLocation(e.target.value)} 
                                        required 
                                        placeholder="City, Suburb, or exact address" 
                                        className="w-full p-3.5 pl-11 md:p-4 md:pl-12 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-medium text-sm md:text-base" 
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 md:space-y-6 pt-4 md:pt-6">
                            <h2 className="text-lg md:text-xl font-bold text-gray-800 dark:text-slate-200 border-b border-gray-100 dark:border-slate-800 pb-3 flex items-center">
                                <ImageIcon className="w-5 h-5 mr-2 text-indigo-500" /> Media & Images
                            </h2>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-8">
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Cover Image</label>
                                    {!coverPreview ? (
                                        <label className="flex flex-col items-center justify-center w-full h-40 md:h-48 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl cursor-pointer bg-gray-50 dark:bg-slate-950 hover:bg-gray-100 dark:hover:bg-slate-800 hover:border-indigo-400 transition-all group">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <UploadCloud className="w-8 h-8 md:w-10 md:h-10 text-gray-400 dark:text-slate-500 group-hover:text-indigo-500 mb-2 md:mb-3 transition-colors" />
                                                <p className="mb-1 text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium"><span className="font-bold text-indigo-600">Click to upload</span></p>
                                            </div>
                                            <input type="file" accept="image/*" className="hidden" onChange={handleCoverSelect} />
                                        </label>
                                    ) : (
                                        <div className="relative w-full h-40 md:h-48 rounded-2xl overflow-hidden group shadow-md border border-gray-200 dark:border-slate-700">
                                            <img src={coverPreview} className="w-full h-full object-cover" alt="Cover Preview" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <button type="button" onClick={removeCoverFile} className="bg-rose-500 text-white p-2 rounded-full hover:bg-rose-600 transition-transform transform hover:scale-110 shadow-lg">
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Gallery Images</label>
                                    <label className="flex flex-col items-center justify-center w-full h-40 md:h-48 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl cursor-pointer bg-gray-50 dark:bg-slate-950 hover:bg-gray-100 dark:hover:bg-slate-800 hover:border-indigo-400 transition-all group">
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                            <ImageIcon className="w-8 h-8 md:w-10 md:h-10 text-gray-400 dark:text-slate-500 group-hover:text-indigo-500 mb-2 md:mb-3 transition-colors" />
                                            <p className="mb-1 text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium"><span className="font-bold text-indigo-600">Click to add</span></p>
                                        </div>
                                        <input type="file" multiple accept="image/*" className="hidden" onChange={handleGallerySelect} />
                                    </label>
                                </div>
                            </div>

                            {galleryPreviews.length > 0 && (
                                <div className="mt-4">
                                    <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mb-3">Gallery ({galleryPreviews.length})</p>
                                    <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                                        {galleryPreviews.map((src, idx) => (
                                            <div key={idx} className="relative w-28 h-28 flex-shrink-0 rounded-xl overflow-hidden group shadow-sm border border-gray-200 dark:border-slate-700">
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
                            <h2 className="text-xl font-bold text-gray-800 dark:text-slate-200 border-b border-gray-100 dark:border-slate-800 pb-3 flex items-center">
                                <List className="w-5 h-5 mr-2 text-indigo-500" /> Specific Details
                            </h2>
                            
                            {adCategory === 'job' ? (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Salary Range</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                                                <input 
                                                    value={salaryRange} 
                                                    onChange={e => setSalaryRange(e.target.value)} 
                                                    required 
                                                    placeholder="$50k - $70k or $25/hr" 
                                                    className="w-full p-4 pl-12 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium" 
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Job Type</label>
                                            <select value={jobType} onChange={e => setJobType(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-gray-700 dark:text-slate-300">
                                                <option value="FT">Full-time</option>
                                                <option value="PT">Part-time</option>
                                                <option value="CT">Contract</option>
                                                <option value="CS">Casual</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Key Requirements</label>
                                        <textarea value={requirements} onChange={e => setRequirements(e.target.value)} required placeholder="Main skills required..." className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium" rows={4} />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Price per Week ($)</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                                                <input 
                                                    value={pricePerWeek} 
                                                    onChange={e => setPricePerWeek(e.target.value)} 
                                                    type="number" 
                                                    step="0.01" 
                                                    required 
                                                    placeholder="e.g. 250" 
                                                    className="w-full p-4 pl-12 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium" 
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Room Type</label>
                                            <select value={roomType} onChange={e => setRoomType(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-gray-700 dark:text-slate-300">
                                                <option value="ST">Studio</option>
                                                <option value="SH">Shared Room</option>
                                                <option value="PR">Private Room</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Included Amenities</label>
                                        <input value={amenities} onChange={e => setAmenities(e.target.value)} placeholder="e.g. WiFi, Parking" required className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all font-medium" />
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="pt-6">
                            <button type="submit" className={`w-full text-white font-black py-5 px-6 rounded-2xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-1 flex items-center justify-center text-lg ${adCategory === 'job' ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30' : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30'}`}>
                                <CheckCircle2 className="w-6 h-6 mr-2" />
                                {isEdit ? 'Update Listing' : `Publish ${adCategory === 'job' ? 'Job' : 'Room'} Listing`}
                            </button>
                        </div>
                        
                        {message && (
                            <div className="mt-6 text-center">
                                <p className={`inline-flex items-center px-6 py-3 rounded-xl font-bold text-sm ${message.includes('success') ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/50' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800/50'}`}>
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

export default function PostAd() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
            <PostAdContent />
        </Suspense>
    );
}
