/**
 * Per-category field schemas that drive the unified post form.
 *
 * Adding a 7th category later = add an entry here + a backend endpoint.
 *
 * Each schema declares:
 *  - The category-specific section title + tips
 *  - Fields with type, validation, default, conditional visibility
 *  - How to read/write the draft localStorage entry
 *  - How to serialize the form state to multipart FormData for POST/PATCH
 *  - The API endpoint and detail-route href builder
 */

import type { MarketplaceCategory } from '../../../types';

// ── Field-type system ──────────────────────────────────────────────

export type FieldType =
    | 'text'
    | 'richtext'
    | 'select'
    | 'currency'
    | 'number'
    | 'year'
    | 'kms'
    | 'date'
    | 'datetime'
    | 'toggle'
    | 'chips'
    | 'predefined-chips'
    | 'url';

export interface SelectOption {
    value: string;
    label: string;
}

export interface FieldDef {
    name: string;                // form-state key
    apiKey?: string;             // FormData key (defaults to `name`)
    label: string;
    type: FieldType;
    required?: boolean;
    placeholder?: string;
    help?: string;
    /** select / predefined-chips options */
    options?: SelectOption[];
    /** number / currency / year limits */
    min?: number;
    max?: number;
    /** Show only when this predicate returns true. Receives the full form state. */
    visibleWhen?: (state: PostFormState) => boolean;
    /** "Mark this field as required only when…" — useful for conditional requireds (e.g. event price required if not free) */
    requiredWhen?: (state: PostFormState) => boolean;
    /** Sentinel placeholder shown when the field is hidden (e.g. service rate=quote → 'Quote on request') */
    hiddenStub?: string;
    /** Default value applied when initialising a new draft */
    default?: string | number | boolean;
    /** For predefined-chips: how many preselected options to expose (the rest go in 'Custom') */
    presetTooltip?: string;
}

// ── Form state shape ───────────────────────────────────────────────

/**
 * The unified form keeps a single flat record. Each key maps to either a
 * string (most fields), a string[] (chips), or a boolean (toggle).
 * Plus shared media fields handled by the form itself, not the schema.
 */
export type PostFormState = Record<string, string | string[] | boolean | number | null | undefined>;

// ── Per-category schema ────────────────────────────────────────────

export interface CategorySchema {
    category: MarketplaceCategory;
    /** Short label used in chooser cards and headers */
    label: string;
    /** Title placeholder e.g. "e.g. Senior Frontend Developer" */
    titlePlaceholder: string;
    /** Section title for the category-specific fields panel */
    sectionTitle: string;
    /** Inline tips shown next to the form */
    tips: string[];
    /** Whether the description editor (Quill) should be shown */
    showDescription: boolean;
    /** Description placeholder/help */
    descriptionHelp?: string;
    /** Category-specific fields rendered between Basic Info and Media */
    fields: FieldDef[];
    /** Endpoint for create (POST) */
    createEndpoint: string;
    /** Endpoint for edit (PATCH) — receives the id */
    editEndpoint: (id: string | number) => string;
    /** Detail route after submit */
    detailHref: (idOrSlug: string | number) => string;
    /** Default form state for a fresh draft */
    initialState: PostFormState;
    /** Custom serializer if needed (defaults to apiKey-based field copy) */
    serialize?: (state: PostFormState, fd: FormData) => void;
    /** Custom validator returning either a single error string or null */
    validate?: (state: PostFormState) => string | null;
    /** Map a fetched listing (from GET endpoint) into form state for editing */
    fromListing?: (data: Record<string, unknown>) => Partial<PostFormState>;
}

// ── Shared helpers ─────────────────────────────────────────────────

const requiredText = (v: unknown, label: string): string | null => {
    if (typeof v !== 'string' || !v.trim()) return `${label} is required.`;
    return null;
};

// ── JOB ─────────────────────────────────────────────────────────────
const JOB_TYPE_OPTS: SelectOption[] = [
    { value: 'FT', label: 'Full-time' },
    { value: 'PT', label: 'Part-time' },
    { value: 'CT', label: 'Contract' },
    { value: 'CS', label: 'Casual' },
];

const jobSchema: CategorySchema = {
    category: 'jobs',
    label: 'Job',
    titlePlaceholder: 'e.g. Senior Frontend Developer',
    sectionTitle: 'Job details',
    showDescription: true,
    descriptionHelp: 'Describe the role, responsibilities and ideal candidate.',
    tips: [
        'Mention the work mode (on-site / remote / hybrid) up front.',
        'List visa or right-to-work requirements clearly.',
        'Posts with a salary range get up to 3× more applicants.',
    ],
    fields: [
        {
            name: 'salary_range', label: 'Salary / compensation', type: 'text', required: true,
            placeholder: 'e.g. $70k–$85k + super',
        },
        {
            name: 'job_type', label: 'Employment type', type: 'select', required: true,
            options: JOB_TYPE_OPTS, default: 'FT',
        },
        {
            name: 'requirements', label: 'Requirements', type: 'chips', required: true,
            placeholder: 'Add a requirement and press Enter…',
            help: 'Add one requirement at a time — they appear as chips.',
        },
    ],
    createEndpoint: '/api/jobs/',
    editEndpoint: (id) => `/api/jobs/${id}/`,
    detailHref: (id) => `/listing/job/${id}`,
    initialState: { job_type: 'FT', requirements: [], salary_range: '' },
    serialize: (state, fd) => {
        fd.append('salary_range', String(state.salary_range || ''));
        fd.append('job_type', String(state.job_type || 'FT'));
        const reqs = Array.isArray(state.requirements) ? state.requirements : [];
        fd.append('requirements', reqs.join('\n'));
    },
    validate: (state) => {
        const reqs = Array.isArray(state.requirements) ? state.requirements : [];
        if (reqs.length === 0) return 'Please add at least one job requirement.';
        return null;
    },
    fromListing: (data) => ({
        salary_range: String(data.salary_range || ''),
        job_type: String(data.job_type || 'FT'),
        requirements: typeof data.requirements === 'string'
            ? data.requirements.split('\n').map((r: string) => r.trim()).filter(Boolean)
            : [],
    }),
};

// ── ROOM ────────────────────────────────────────────────────────────
const ROOM_TYPE_OPTS: SelectOption[] = [
    { value: 'ST', label: 'Studio' },
    { value: 'SH', label: 'Shared' },
    { value: 'PR', label: 'Private Room' },
    { value: 'UN', label: 'Unit' },
    { value: 'AP', label: 'Apartment' },
    { value: 'HO', label: 'House' },
];

const PRESET_AMENITIES: SelectOption[] = [
    { value: 'WiFi', label: 'WiFi' },
    { value: 'Parking', label: 'Parking' },
    { value: 'Private Bathroom', label: 'Private Bathroom' },
    { value: 'Air Conditioning', label: 'Air Conditioning' },
    { value: 'Kitchen Access', label: 'Kitchen Access' },
    { value: 'Furnished', label: 'Furnished' },
    { value: 'Gym', label: 'Gym' },
    { value: 'Swimming Pool', label: 'Swimming Pool' },
    { value: 'Laundry/Washing Machine', label: 'Laundry/Washing Machine' },
];

const roomSchema: CategorySchema = {
    category: 'rooms',
    label: 'Room',
    titlePlaceholder: 'e.g. Spacious studio near the city',
    sectionTitle: 'Room details',
    showDescription: true,
    descriptionHelp: 'Highlight light, transport, who else lives there, lease terms.',
    tips: [
        'Mention the closest train/tram stop and walk time.',
        'Bills included? Bond amount? Lease length? Be explicit.',
        'Photos that include common areas convert 3× better than the room alone.',
    ],
    fields: [
        {
            name: 'price_per_week', label: 'Weekly rent', type: 'currency', required: true,
            placeholder: 'e.g. 380',
        },
        {
            name: 'room_type', label: 'Room type', type: 'select', required: true,
            options: ROOM_TYPE_OPTS, default: 'PR',
        },
        {
            name: 'amenities', label: 'Amenities', type: 'predefined-chips', required: true,
            options: PRESET_AMENITIES,
            help: 'Pick from common amenities or add your own.',
        },
    ],
    createEndpoint: '/api/rooms/',
    editEndpoint: (id) => `/api/rooms/${id}/`,
    detailHref: (id) => `/listing/room/${id}`,
    initialState: { room_type: 'PR', amenities: [], price_per_week: '' },
    serialize: (state, fd) => {
        fd.append('price_per_week', String(state.price_per_week || ''));
        fd.append('room_type', String(state.room_type || 'PR'));
        const amen = Array.isArray(state.amenities) ? state.amenities : [];
        fd.append('amenities', amen.join(', '));
    },
    validate: (state) => {
        const amen = Array.isArray(state.amenities) ? state.amenities : [];
        if (amen.length === 0) return 'Please pick or add at least one amenity.';
        return null;
    },
    fromListing: (data) => ({
        price_per_week: data.price_per_week != null ? String(data.price_per_week) : '',
        room_type: String(data.room_type || 'PR'),
        amenities: typeof data.amenities === 'string'
            ? data.amenities.split(',').map((a: string) => a.trim()).filter(Boolean)
            : [],
    }),
};

// ── ITEM ────────────────────────────────────────────────────────────
const ITEM_SUB_OPTS: SelectOption[] = [
    { value: 'FN', label: 'Furniture' },
    { value: 'EL', label: 'Electronics' },
    { value: 'KT', label: 'Kitchen & appliances' },
    { value: 'CL', label: 'Clothing' },
    { value: 'BK', label: 'Books & media' },
    { value: 'SP', label: 'Sports & outdoors' },
    { value: 'BB', label: 'Baby & kids' },
    { value: 'GD', label: 'Garden & DIY' },
    { value: 'OT', label: 'Other' },
];
const ITEM_CONDITION_OPTS: SelectOption[] = [
    { value: 'NW', label: 'New' },
    { value: 'LN', label: 'Like new' },
    { value: 'US', label: 'Used — good' },
    { value: 'FR', label: 'For repair / parts' },
];

const itemSchema: CategorySchema = {
    category: 'items',
    label: 'Item',
    titlePlaceholder: 'e.g. IKEA Malm bed frame (Queen)',
    sectionTitle: 'Item details',
    showDescription: true,
    descriptionHelp: 'Cover dimensions, condition details, why you’re selling.',
    tips: [
        'Photos taken from multiple angles get 4× more inquiries.',
        'Honest about flaws? Buyers trust you more and pay faster.',
        'Pickup suburb in the title speeds up the right matches.',
    ],
    fields: [
        {
            name: 'subcategory', label: 'Category', type: 'select', required: true,
            options: ITEM_SUB_OPTS, default: 'OT',
        },
        {
            name: 'condition', label: 'Condition', type: 'select', required: true,
            options: ITEM_CONDITION_OPTS, default: 'US',
        },
        {
            name: 'is_free', label: 'Listing this for free', type: 'toggle', default: false,
            help: 'Turn on to give this away. The price field disappears and we submit $0.',
        },
        {
            name: 'price', label: 'Price', type: 'currency',
            placeholder: 'e.g. 180',
            requiredWhen: (s) => !s.is_free,
            visibleWhen: (s) => !s.is_free,
            hiddenStub: 'Free',
        },
        {
            name: 'is_negotiable', label: 'Price is negotiable', type: 'toggle', default: false,
            visibleWhen: (s) => !s.is_free,
        },
    ],
    createEndpoint: '/api/items/',
    editEndpoint: (id) => `/api/items/${id}/`,
    detailHref: (id) => `/listing/item/${id}`,
    initialState: {
        subcategory: 'OT', condition: 'US', is_free: false, price: '', is_negotiable: false,
    },
    serialize: (state, fd) => {
        fd.append('subcategory', String(state.subcategory || 'OT'));
        fd.append('condition', String(state.condition || 'US'));
        fd.append('is_free', String(!!state.is_free));
        fd.append('is_negotiable', String(!!state.is_negotiable && !state.is_free));
        const price = state.is_free ? '0' : String(state.price || '');
        fd.append('price', price);
    },
    fromListing: (data) => ({
        subcategory: String(data.subcategory || 'OT'),
        condition: String(data.condition || 'US'),
        is_free: !!data.is_free,
        is_negotiable: !!data.is_negotiable,
        price: data.price != null ? String(data.price) : '',
    }),
};

// ── VEHICLE ─────────────────────────────────────────────────────────
const VEHICLE_SUB_OPTS: SelectOption[] = [
    { value: 'CR', label: 'Car' },
    { value: 'MC', label: 'Motorcycle' },
    { value: 'SC', label: 'Scooter' },
    { value: 'BC', label: 'Bicycle' },
    { value: 'OT', label: 'Other' },
];
const TRANSMISSION_OPTS: SelectOption[] = [
    { value: 'AT', label: 'Automatic' },
    { value: 'MN', label: 'Manual' },
    { value: 'NA', label: 'N/A' },
];
const FUEL_OPTS: SelectOption[] = [
    { value: 'PT', label: 'Petrol' },
    { value: 'DS', label: 'Diesel' },
    { value: 'EV', label: 'Electric' },
    { value: 'HB', label: 'Hybrid' },
    { value: 'NA', label: 'N/A' },
];
const VEHICLE_CONDITION_OPTS: SelectOption[] = [
    { value: 'NW', label: 'New' },
    { value: 'UE', label: 'Used — excellent' },
    { value: 'UG', label: 'Used — good' },
    { value: 'UF', label: 'Used — fair' },
    { value: 'FR', label: 'For repair / parts' },
];

const vehicleSchema: CategorySchema = {
    category: 'vehicles',
    label: 'Vehicle',
    titlePlaceholder: 'e.g. 2018 Toyota Corolla Hybrid',
    sectionTitle: 'Vehicle details',
    showDescription: true,
    descriptionHelp: 'Service history, ownership, condition notes, why you’re selling.',
    tips: [
        'Include rego expiry and any service records — fast trust signal.',
        'Front, rear, both sides, dash, engine bay — six photos is the magic number.',
        'Mention if you have a roadworthy certificate or are willing to provide one.',
    ],
    fields: [
        {
            name: 'subcategory', label: 'Vehicle type', type: 'select', required: true,
            options: VEHICLE_SUB_OPTS, default: 'CR',
        },
        {
            name: 'condition', label: 'Condition', type: 'select', required: true,
            options: VEHICLE_CONDITION_OPTS, default: 'UG',
        },
        { name: 'make', label: 'Make', type: 'text', placeholder: 'e.g. Toyota' },
        { name: 'model', label: 'Model', type: 'text', placeholder: 'e.g. Corolla' },
        { name: 'year', label: 'Year', type: 'year', placeholder: 'Select year' },
        { name: 'kms', label: 'Odometer (km)', type: 'kms', placeholder: 'e.g. 78,000' },
        {
            name: 'transmission', label: 'Transmission', type: 'select',
            options: TRANSMISSION_OPTS, default: 'NA',
        },
        {
            name: 'fuel', label: 'Fuel', type: 'select',
            options: FUEL_OPTS, default: 'NA',
        },
        { name: 'rego_expiry', label: 'Rego expiry', type: 'date' },
        {
            name: 'price', label: 'Asking price', type: 'currency', required: true,
            placeholder: 'e.g. 18500',
        },
        { name: 'is_negotiable', label: 'Price is negotiable', type: 'toggle', default: false },
    ],
    createEndpoint: '/api/vehicles/',
    editEndpoint: (id) => `/api/vehicles/${id}/`,
    detailHref: (id) => `/listing/vehicle/${id}`,
    initialState: {
        subcategory: 'CR', condition: 'UG', make: '', model: '', year: '',
        kms: '', transmission: 'NA', fuel: 'NA', rego_expiry: '',
        price: '', is_negotiable: false,
    },
    serialize: (state, fd) => {
        fd.append('subcategory', String(state.subcategory || 'CR'));
        fd.append('condition', String(state.condition || 'UG'));
        fd.append('make', String(state.make || ''));
        fd.append('model', String(state.model || ''));
        if (state.year) fd.append('year', String(state.year));
        if (state.kms) fd.append('kms', String(state.kms));
        fd.append('transmission', String(state.transmission || 'NA'));
        fd.append('fuel', String(state.fuel || 'NA'));
        if (state.rego_expiry) fd.append('rego_expiry', String(state.rego_expiry));
        fd.append('price', String(state.price || ''));
        fd.append('is_negotiable', String(!!state.is_negotiable));
    },
    fromListing: (data) => ({
        subcategory: String(data.subcategory || 'CR'),
        condition: String(data.condition || 'UG'),
        make: String(data.make || ''),
        model: String(data.model || ''),
        year: data.year != null ? String(data.year) : '',
        kms: data.kms != null ? String(data.kms) : '',
        transmission: String(data.transmission || 'NA'),
        fuel: String(data.fuel || 'NA'),
        rego_expiry: data.rego_expiry != null ? String(data.rego_expiry) : '',
        price: data.price != null ? String(data.price) : '',
        is_negotiable: !!data.is_negotiable,
    }),
};

// ── SERVICE ─────────────────────────────────────────────────────────
const SERVICE_SUB_OPTS: SelectOption[] = [
    { value: 'TU', label: 'Tutoring & education' },
    { value: 'PH', label: 'Photography & video' },
    { value: 'BT', label: 'Beauty & wellness' },
    { value: 'HM', label: 'Handyman & repairs' },
    { value: 'CL', label: 'Cleaning' },
    { value: 'MV', label: 'Moving & delivery' },
    { value: 'LE', label: 'Legal & migration' },
    { value: 'FN', label: 'Finance & accounting' },
    { value: 'CC', label: 'Childcare & pets' },
    { value: 'IT', label: 'IT & tech' },
    { value: 'OT', label: 'Other' },
];
const RATE_TYPE_OPTS: SelectOption[] = [
    { value: 'HR', label: 'Per hour' },
    { value: 'FX', label: 'Fixed price' },
    { value: 'QT', label: 'Get a quote' },
];

const serviceSchema: CategorySchema = {
    category: 'services',
    label: 'Service',
    titlePlaceholder: 'e.g. Math & Physics Tutoring (HSC & VCE)',
    sectionTitle: 'Service details',
    showDescription: true,
    descriptionHelp: 'Explain experience, what’s included, how you deliver, references.',
    tips: [
        'Specify in-person, online, or both — newcomers value clarity.',
        'Add credentials or years of experience to build trust quickly.',
        'Mention which suburbs you cover or "Online" — saves back-and-forth.',
    ],
    fields: [
        {
            name: 'subcategory', label: 'Service type', type: 'select', required: true,
            options: SERVICE_SUB_OPTS, default: 'OT',
        },
        {
            name: 'rate_type', label: 'Pricing', type: 'select', required: true,
            options: RATE_TYPE_OPTS, default: 'HR',
            help: 'Choose how you charge. "Get a quote" hides the price field.',
        },
        {
            name: 'price', label: 'Price', type: 'currency',
            placeholder: 'e.g. 80',
            requiredWhen: (s) => s.rate_type !== 'QT',
            visibleWhen: (s) => s.rate_type !== 'QT',
            hiddenStub: 'Quote on request',
        },
        {
            name: 'availability', label: 'Availability', type: 'text',
            placeholder: 'e.g. Weekday evenings + Saturday',
        },
        {
            name: 'service_area', label: 'Service area', type: 'text',
            placeholder: 'e.g. Sydney CBD + 10km, or "Online only"',
        },
    ],
    createEndpoint: '/api/services/',
    editEndpoint: (id) => `/api/services/${id}/`,
    detailHref: (id) => `/listing/service/${id}`,
    initialState: {
        subcategory: 'OT', rate_type: 'HR', price: '',
        availability: '', service_area: '',
    },
    serialize: (state, fd) => {
        fd.append('subcategory', String(state.subcategory || 'OT'));
        fd.append('rate_type', String(state.rate_type || 'HR'));
        if (state.rate_type !== 'QT' && state.price) {
            fd.append('price', String(state.price));
        }
        if (state.availability) fd.append('availability', String(state.availability));
        if (state.service_area) fd.append('service_area', String(state.service_area));
    },
    fromListing: (data) => ({
        subcategory: String(data.subcategory || 'OT'),
        rate_type: String(data.rate_type || 'HR'),
        price: data.price != null ? String(data.price) : '',
        availability: String(data.availability || ''),
        service_area: String(data.service_area || ''),
    }),
};

// ── EVENT ───────────────────────────────────────────────────────────
const EVENT_SUB_OPTS: SelectOption[] = [
    { value: 'MU', label: 'Meetup' },
    { value: 'LG', label: 'Language exchange' },
    { value: 'SP', label: 'Sports & fitness' },
    { value: 'CU', label: 'Cultural & arts' },
    { value: 'PR', label: 'Professional & networking' },
    { value: 'VL', label: 'Volunteer' },
    { value: 'OT', label: 'Other' },
];

const eventSchema: CategorySchema = {
    category: 'events',
    label: 'Event',
    titlePlaceholder: 'e.g. Newcomer Welcome Mixer — Sydney',
    sectionTitle: 'Event details',
    showDescription: true,
    descriptionHelp: 'What attendees will get, what to bring, anything language-specific.',
    tips: [
        'Most successful events are posted 7–14 days ahead. Too late = empty room.',
        'A clear capacity sets expectations. Honest beats hype.',
        'Add an RSVP link if you’re using a separate tool — saves DMs.',
    ],
    fields: [
        {
            name: 'subcategory', label: 'Event type', type: 'select', required: true,
            options: EVENT_SUB_OPTS, default: 'MU',
        },
        {
            name: 'starts_at', label: 'Start date & time', type: 'datetime', required: true,
        },
        {
            name: 'ends_at', label: 'End date & time', type: 'datetime',
            help: 'Optional — leave blank if it’s open-ended.',
        },
        {
            name: 'capacity', label: 'Capacity', type: 'number', min: 1,
            placeholder: 'e.g. 80', help: 'Leave blank for unlimited.',
        },
        {
            name: 'is_free', label: 'Free event', type: 'toggle', default: true,
            help: 'Most community events are free. Switch off to charge a fee.',
        },
        {
            name: 'price', label: 'Price per attendee', type: 'currency',
            placeholder: 'e.g. 15',
            requiredWhen: (s) => !s.is_free,
            visibleWhen: (s) => !s.is_free,
            hiddenStub: 'Free',
        },
        {
            name: 'rsvp_url', label: 'RSVP / ticket link', type: 'url',
            placeholder: 'https://…',
        },
    ],
    createEndpoint: '/api/events/',
    editEndpoint: (id) => `/api/events/${id}/`,
    detailHref: (id) => `/listing/event/${id}`,
    initialState: {
        subcategory: 'MU', starts_at: '', ends_at: '',
        capacity: '', is_free: true, price: '', rsvp_url: '',
    },
    serialize: (state, fd) => {
        fd.append('subcategory', String(state.subcategory || 'MU'));
        fd.append('starts_at', String(state.starts_at || ''));
        if (state.ends_at) fd.append('ends_at', String(state.ends_at));
        if (state.capacity) fd.append('capacity', String(state.capacity));
        const isFree = !!state.is_free;
        fd.append('is_free', String(isFree));
        if (!isFree && state.price) fd.append('price', String(state.price));
        if (state.rsvp_url) fd.append('rsvp_url', String(state.rsvp_url));
    },
    validate: (state) => {
        const starts = state.starts_at ? String(state.starts_at) : '';
        const ends = state.ends_at ? String(state.ends_at) : '';
        if (starts) {
            const startMs = new Date(starts).getTime();
            if (isNaN(startMs)) return 'Start date & time is invalid.';
            if (startMs < Date.now() - 60 * 60 * 1000) {
                return 'Event start time must be in the future.';
            }
            if (ends) {
                const endMs = new Date(ends).getTime();
                if (!isNaN(endMs) && endMs < startMs) {
                    return 'End time must be after the start time.';
                }
            }
        }
        if (!state.is_free) {
            const p = parseFloat(String(state.price || '0'));
            if (!p || p < 0) return 'Price is required when the event is not free.';
        }
        return null;
    },
    fromListing: (data) => ({
        subcategory: String(data.subcategory || 'MU'),
        starts_at: typeof data.starts_at === 'string' ? data.starts_at.slice(0, 16) : '',
        ends_at: typeof data.ends_at === 'string' ? data.ends_at.slice(0, 16) : '',
        capacity: data.capacity != null ? String(data.capacity) : '',
        is_free: !!data.is_free,
        price: data.price != null ? String(data.price) : '',
        rsvp_url: String(data.rsvp_url || ''),
    }),
};

// ── Registry export ────────────────────────────────────────────────

export const POST_SCHEMAS: Record<MarketplaceCategory, CategorySchema> = {
    jobs: jobSchema,
    rooms: roomSchema,
    items: itemSchema,
    vehicles: vehicleSchema,
    services: serviceSchema,
    events: eventSchema,
};

// ── Generic validation runner ──────────────────────────────────────

export function runFieldValidation(
    schema: CategorySchema,
    state: PostFormState,
    title: string,
    location: string,
    description: string,
): string | null {
    const titleErr = requiredText(title, 'Title');
    if (titleErr) return titleErr;
    if (title.length > 255) return 'Title cannot exceed 255 characters.';

    const locErr = requiredText(location, 'Location');
    if (locErr) return locErr;
    if (location.length > 255) return 'Location cannot exceed 255 characters.';

    if (schema.showDescription) {
        const plain = (description || '').replace(/<[^>]*>/g, '').trim();
        if (plain.length > 10000) return 'Description cannot exceed 10,000 characters.';
    }

    for (const f of schema.fields) {
        const visible = !f.visibleWhen || f.visibleWhen(state);
        if (!visible) continue;
        const required = f.required || (f.requiredWhen ? f.requiredWhen(state) : false);
        if (!required) continue;
        const v = state[f.name];
        if (Array.isArray(v)) {
            if (v.length === 0) return `${f.label} is required.`;
        } else if (typeof v === 'boolean') {
            // booleans are fine either way
        } else if (v == null || String(v).trim() === '') {
            return `${f.label} is required.`;
        }
    }

    if (schema.validate) return schema.validate(state);
    return null;
}
