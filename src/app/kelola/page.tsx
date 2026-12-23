import { createClient } from "@/lib/supabase/server";
import { logoutPemilik } from "./login/actions";


export default async function BerandaSementara() {
  const supabase = await createClient();
  const { data: profil } = await supabase.from("profil_toko").select("nama_toko, no_wa").single();
  const { count: jumlahProduk } = await supabase
    .from("produk")
    .select("*", { count: "exact", head: true });

  return (
    <main className="min-h-screen p-4 max-w-md mx-auto">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <h1 className="text-xl font-bold text-[#1C1917]">
          Beranda {profil?.nama_toko || "TB Darma"}
        </h1>
        <p className="text-sm text-stone-600">
          Login berhasil dan database terhubung. Jumlah barang contoh di database:{" "}
          <strong className="text-[#1C1917]">{jumlahProduk ?? 0} barang</strong>.
        </p>

        <form action={logoutPemilik}>
          <button
            type="submit"
            className="w-full h-12 rounded-xl border border-stone-300 text-stone-800 font-semibold hover:bg-stone-100 cursor-pointer"
          >
            Keluar
          </button>
        </form>
      </div>
    </main>
  );
}