const REPO_URL = 'https://github.com/znpdilek/kulturota';

const SECTIONS = [
  {
    title: 'Bu site nedir?',
    body: ['KültürRota, kişisel bir portföy projesidir; ticari bir hizmet değildir ve reklam göstermez.'],
  },
  {
    title: 'Hangi veriler saklanır?',
    body: [
      'Hesap bilgileri: e-posta, kullanıcı adı, doğum tarihi (18 yaş kontrolü için) ve KVKK onay zamanı.',
      'Şifreniz açık haliyle tutulmaz; geri çevrilemeyen bir özeti (argon2id) saklanır.',
      'Oturum güvenliği ve işlem kayıtları için IP adresi ve tarayıcı bilgisi.',
      'Eklediğiniz içerikler: rotalar, favoriler, yorumlar ve fotoğraflar.',
    ],
  },
  {
    title: 'Ne için kullanılır?',
    body: [
      'Hesabınızı açmak, oturumunuzu korumak ve eklediğiniz içerikleri göstermek için.',
      'Yorumlarınız, fotoğraflarınız ve herkese açık rotalarınız diğer ziyaretçilere görünür.',
      'Fotoğraflardaki konum bilgisi (EXIF GPS) yayımlanmadan önce temizlenir.',
    ],
  },
  {
    title: 'Üçüncü taraflar',
    body: [
      'Site; barındırma, veritabanı ve e-posta için dış hizmet sağlayıcıların sunucularında çalışır. Bu sunucular yurt dışında olabilir.',
      'Harita görselleri OpenStreetMap, bazı mekan fotoğrafları Wikimedia sunucularından yüklenir; bu sunucular IP adresinizi görür.',
    ],
  },
  {
    title: 'Tarayıcıda saklananlar',
    body: ['Oturum bilginiz ve rota taslağınız tarayıcınızda tutulur; çıkış yaptığınızda silinir.'],
  },
  {
    title: 'Haklarınız',
    body: [
      'KVKK madde 11 kapsamında verilerinizin bir kopyasını, düzeltilmesini veya silinmesini isteyebilirsiniz.',
      'Hesap silindiğinde içerikleriniz de silinir; işlem kayıtları kimliğinizle bağı koparılarak saklanır.',
    ],
  },
];

const PrivacyPage = () => (
  <div className="bg-cream min-h-screen p-6 md:p-12">
    <article className="max-w-3xl mx-auto bg-white rounded-card shadow-card border border-stone-100 p-6 md:p-10">
      <h1 className="font-display text-3xl text-sienna mb-8">KVKK Aydınlatma Metni</h1>
      {SECTIONS.map(({ title, body }) => (
        <section key={title} className="mb-6">
          <h2 className="font-display text-xl text-obsidian mb-2">{title}</h2>
          <ul className="list-disc pl-5 space-y-1 font-body text-stone-700">
            {body.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="font-body text-stone-700">
        İletişim için{' '}
        <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer" className="text-sienna underline">
          GitHub sayfasını
        </a>{' '}
        kullanabilirsiniz. Orası herkese açıktır; lütfen kişisel bilgi yazmayın.
      </p>
    </article>
  </div>
);

export default PrivacyPage;
