"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useRouter } from 'next/navigation';
import { MapPin, Briefcase, Home, CheckCircle2, MessageCircle, Image as ImageIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';

const MapComponent = dynamic(() => import('../../../../components/MapComponent'), { ssr: false });

export default function ListingDetail() {
    const params = useParams();
    const router = useRouter();
    const type = params.type;
    const id = params.id;

    const [listing, setListing] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [actionMessage, setActionMessage] = useState('');

    useEffect(() => {
        const endpoint = type === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/`;

        axios.get(endpoint)
            .then(res => {
                setListing(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [type, id]);

    const handleAction = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('You must be logged in to apply or message!');
            router.push(`/login?redirect=/listing/${type}/${id}`);
            return;
        }

        if (type === 'room') {
            try {
                await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/messages/send/`, {
                    receiver: listing.owner,
                    content: `Hi, I am interested in ${listing.title}`
                }, { headers: { Authorization: `Bearer ${token}` } });
                setActionMessage('Message sent successfully!');
            } catch (err) {
                setActionMessage('Failed to send message.');
            }
        } else {
            try {
                await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/apply/`, {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setActionMessage('Application submitted successfully!');
            } catch (err: any) {
                setActionMessage(err.response?.data?.detail || 'Failed to apply.');
            }
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;
    if (!listing) return <div className="min-h-screen flex items-center justify-center text-gray-500">Listing not found</div>;

    const isJob = type === 'job';

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
                {(() => {
                    const placeholderImg = isJob ? '/placeholder-job-v2.png' : '/placeholder-room-v2.png';
                    const coverSrc = listing.cover_image
                        ? (listing.cover_image.startsWith('http') ? listing.cover_image : `http://127.0.0.1:8000${listing.cover_image}`)
                        : placeholderImg;
                    return (
                        <div className="w-full h-72 relative bg-gray-200">
                            <Image src={coverSrc} alt={listing.title} fill className="object-cover" priority />
                        </div>
                    );
                })()}

                <div className="p-10">
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-4xl font-black text-gray-900 mb-2">{listing.title}</h1>
                            <div className="flex items-center text-gray-500 mb-6 text-lg">
                                <MapPin className="w-5 h-5 mr-1" />
                                <span>{listing.location}</span>
                            </div>
                        </div>
                        <span className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-full font-bold text-sm tracking-wide uppercase">
                            {isJob ? 'Job' : 'Room'}
                        </span>
                    </div>

                    <div className="flex gap-4 mb-8">
                        {isJob ? (
                            <>
                                <div className="bg-blue-50 text-blue-800 px-4 py-3 rounded-xl flex items-center shadow-sm">
                                    <Briefcase className="w-5 h-5 mr-2" />
                                    <span className="font-semibold">{listing.salary_range}</span>
                                </div>
                                <div className="bg-gray-100 text-gray-700 px-4 py-3 rounded-xl font-semibold shadow-sm">
                                    {listing.job_type === 'FT' ? 'Full-time' : listing.job_type === 'PT' ? 'Part-time' : 'Contract'}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="bg-emerald-50 text-emerald-800 px-4 py-3 rounded-xl flex items-center shadow-sm">
                                    <Home className="w-5 h-5 mr-2" />
                                    <span className="font-semibold">${listing.price_per_week} / week</span>
                                </div>
                                <div className="bg-gray-100 text-gray-700 px-4 py-3 rounded-xl font-semibold shadow-sm">
                                    {listing.room_type === 'ST' ? 'Studio' : listing.room_type === 'PR' ? 'Private Room' : 'Shared Room'}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mb-10">
                        <div className="lg:col-span-2 prose max-w-none text-gray-700 leading-relaxed text-lg">
                            <h3 className="text-xl font-bold text-gray-900 mb-3">Description</h3>
                            {/* Rendering HTML carefully since we used React Quill */}
                            <div dangerouslySetInnerHTML={{ __html: listing.description }} className="bg-white" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-3">Location</h3>
                            <MapComponent locationString={listing.location} />
                        </div>
                    </div>

                    {listing.gallery && listing.gallery.length > 0 && (
                        <div className="mb-10">
                            <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center"><ImageIcon className="w-5 h-5 mr-2" /> Gallery</h3>
                            <div className="flex gap-4 overflow-x-auto pb-4">
                                {listing.gallery.map((img: string, idx: number) => (
                                    <div key={idx} className="h-40 w-60 relative flex-shrink-0">
                                        <Image src={img} fill className="rounded-lg shadow-sm border border-gray-200 object-cover" alt="Gallery" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {isJob && listing.requirements && (
                        <div className="mb-10">
                            <h3 className="text-xl font-bold text-gray-900 mb-3">Requirements</h3>
                            <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg border border-gray-100">{listing.requirements}</p>
                        </div>
                    )}

                    {!isJob && listing.amenities && (
                        <div className="mb-10">
                            <h3 className="text-xl font-bold text-gray-900 mb-3">Amenities</h3>
                            <div className="flex flex-wrap gap-2">
                                {listing.amenities.split(',').map((amenity: string, i: number) => (
                                    <span key={i} className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium">
                                        {amenity.trim()}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="border-t border-gray-100 pt-8 flex flex-col md:flex-row items-center justify-center gap-4">
                        <button
                            onClick={handleAction}
                            className={`w-full md:w-auto px-10 py-4 rounded-xl font-bold text-lg text-white shadow-lg transition transform hover:-translate-y-1 ${isJob ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                                } flex items-center justify-center`}
                        >
                            {isJob ? <><CheckCircle2 className="w-5 h-5 mr-2" /> Apply Now</> : <><MessageCircle className="w-5 h-5 mr-2" /> Message Landlord</>}
                        </button>
                        <button
                            onClick={() => router.push(`/chat/${type}_${listing.id}`)}
                            className={`w-full md:w-auto px-10 py-4 rounded-xl font-bold text-lg shadow-sm transition transform hover:-translate-y-1 ${isJob ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                } flex items-center justify-center`}
                        >
                            <MessageCircle className="w-5 h-5 mr-2" /> Live Chat
                        </button>
                    </div>
                    {actionMessage && <div className="mt-4 text-center"><p className="font-medium text-indigo-600 bg-indigo-50 inline-block px-4 py-2 rounded-lg">{actionMessage}</p></div>}
                </div>
            </div>
        </div>
    );
}
