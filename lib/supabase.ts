import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bjemuxkkayfmrpcfzidk.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJqZW11eGtrYXlmbXJwY2Z6aWRrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5MTU4MDAsImV4cCI6MjA4MTQ5MTgwMH0.Uao56G_uPR40SLokEZinvRS87U7dPyfOeiokLDtVXro';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
