"use client";
export default function ChatReminder() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-center font-semibold text-red-500 text-lg">Xatırlatma</p>
      <p className="mt-2 text-xs text-white/55 leading-relaxed">
        Bu platformda ünsiyyət yalnız qarşılıqlı razılıq əsasında qurulur.
        Qarşı tərəf razılıq vermədiyi halda heç bir mesaj göndərilə və ya qəbul
        edilə bilməz. Bütün ünsiyyət müvəqqəti xarakter daşıyır. Sessiya başa
        çatdıqda mesajlar avtomatik olaraq silinir və məlumatlar saxlanılmır.
        Burada məqsəd rahat, təhlükəsiz və hörmətə əsaslanan əlaqə yaratmaqdır.
        Naharlaşa yaxından və ya qayıdalara zidd davranışlara icazə verilmir.
      </p>
    </div>
  );
}
