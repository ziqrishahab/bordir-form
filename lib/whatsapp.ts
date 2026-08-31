export function generateWANotifyLink(phone: string, customerName: string, orderId: string) {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('08')) {
    cleaned = '628' + cleaned.substring(2);
  }

  // Menggunakan 8 karakter pertama dari UUID sebagai ID singkat
  const shortId = orderId.substring(0, 8);
  const message = `Halo ${customerName},\n\nPesanan bordir Anda dengan Kode/ID *#${shortId}* di *Toko Bordir Harapan Abah* sudah *SELESAI* dan siap diambil.\n\nTerima kasih!`;

  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}
