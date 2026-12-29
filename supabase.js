
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabaseUrl = "https://wewrepddayzfswfgvymt.supabase.co";

const supabaseKey = "sb_publishable_xm9uoaKhExighGL7vYj8bQ_K3s99atD";

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
