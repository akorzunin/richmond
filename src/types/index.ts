export interface TyCat {
    id: number;
    ownerId: number | null;
    name: string;
    age: number;
    weight: number;
    breed: string;
    habits: string[];
    description: string;
    isCatOfWeek?: boolean;
    logo_path: string;
    logo_original_path?: string;
    gallery: string[];
    gallery_original?: string[];
    created_at?: string;
    updated_at?: string;
    birthDate?: string;
}
