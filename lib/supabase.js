import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

// Web uygulamasıyla AYNI Supabase projesi.
// "publishable" anahtar herkese açıktır, istemcide kullanımı güvenlidir.
const SUPABASE_URL = "https://wtacitrrgjonbofcwsay.supabase.co";
const SUPABASE_KEY = "sb_publishable_Bby7oZA9ORN_hqMazuR3Zw_OLddZwBH";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
