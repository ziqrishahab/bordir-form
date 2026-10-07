import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        const supabase = getSupabase();
        const body = await request.json();
        const { pemesan, whatsapp, rincian } = body;

        if (!pemesan || !whatsapp || !rincian) {
            return NextResponse.json({ error: 'Data tidak lengkap!' }, { status: 400 });
        }

        const { data, error } = await supabase
            .from('orders')
            .insert([{ 
                pemesan, 
                whatsapp, 
                rincian, 
                status: 'Proses'
            }])
            .select();

        if (error) throw error;

        // --- Kirim Notifikasi via ntfy ---
        try {
            let totalItems = 0;
            let detailStr = "";
            
            if (rincian && typeof rincian === 'object') {
                Object.entries(rincian).forEach(([cat, items]: [string, any]) => {
                    if (Array.isArray(items) && items.length > 0) {
                        detailStr += `\n[${cat}]`;
                        items.forEach((it: any) => { 
                            totalItems += parseInt(it.qty) || 0; 
                            detailStr += `\n- ${it.ejaan} (${it.qty} pcs)`;
                        });
                    }
                });
            }

            const message = `Pemesan: ${pemesan}\nWA: ${whatsapp}\nTotal: ${totalItems} Item\n\nRincian Pesanan:${detailStr}`;
            
            await fetch('https://ntfy.sh/notif-bordir-abah-secret-5658533', {
                method: 'POST',
                body: message,
                headers: {
                    // PENTING: Node.js fetch error jika ada emoji (non-ASCII) di dalam Header HTTP.
                    'Title': 'Pesanan Baru Masuk',
                    'Priority': 'high'
                }
            });
        } catch (notifErr) {
            console.error('Ntfy error logic:', notifErr);
        }
        // ---------------------------------

        return NextResponse.json({ success: true, data }, { status: 201 });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const supabase = getSupabase();
        const { searchParams } = new URL(request.url);
        const whatsapp = searchParams.get('whatsapp');

        let query = supabase.from('orders').select('*').order('created_at', { ascending: false });

        if (whatsapp) {
            // Escape karakter wildcard LIKE agar user tidak bisa abuse pattern matching
            const sanitized = whatsapp.replace(/[%_\\]/g, '\\$&');
            query = query.ilike('whatsapp', `%${sanitized}%`);
        }

        const { data, error } = await query;

        if (error) throw error;

        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    // Hanya admin yang terautentikasi yang boleh mengubah pesanan
    if (!isAdminRequest(request)) {
        return NextResponse.json({ error: 'Akses ditolak. Token admin tidak valid.' }, { status: 401 });
    }

    try {
        const supabase = getSupabase();
        const body = await request.json();
        const { id, status, pemesan, whatsapp } = body;

        if (!id) {
            return NextResponse.json({ error: 'ID diperlukan!' }, { status: 400 });
        }

        const updates: any = {};
        if (pemesan !== undefined) updates.pemesan = pemesan;
        if (whatsapp !== undefined) updates.whatsapp = whatsapp;
        if (status !== undefined) {
            updates.status = status;
            updates.selesai_at = status === 'Selesai' ? new Date().toISOString() : null;
        }

        const { data, error } = await supabase
            .from('orders')
            .update(updates)
            .eq('id', id)
            .select();

        if (error) throw error;

        return NextResponse.json({ success: true, data }, { status: 200 });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    // Hanya admin yang terautentikasi yang boleh menghapus pesanan
    if (!isAdminRequest(request)) {
        return NextResponse.json({ error: 'Akses ditolak. Token admin tidak valid.' }, { status: 401 });
    }

    try {
        const supabase = getSupabase();
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'ID diperlukan!' }, { status: 400 });
        }

        const { error } = await supabase
            .from('orders')
            .delete()
            .eq('id', id);

        if (error) throw error;

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}