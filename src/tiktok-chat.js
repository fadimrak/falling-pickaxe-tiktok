const { TikTokLiveConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

// Config dosyasından TikTok kullanıcı adını oku
const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const tiktokUsername = config.TIKTOK_USERNAME;

if (!tiktokUsername) {
    console.error('Hata: config.json dosyasında TIKTOK_USERNAME ayarı bulunamadı!');
    process.exit(1);
}

const ws = new WebSocket('ws://localhost:8080');

// Kullanıcı adını temizleyen fonksiyon
function sanitizeUsername(user) {
    let name = user.nickname || user.uniqueId || user.userId || '';
    // Zero-width ve ASCII dışı karakterleri temizle
    name = name.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/[^\x20-\x7E]/g, '').trim();
    // Eğer tamamen boşsa, uniqueId veya userId'yi dene
    if (!name) {
        name = user.uniqueId || user.userId || 'unknown';
    }
    return name;
}

const tiktok = new TikTokLiveConnection(tiktokUsername);

tiktok.connect().then(() => {
    console.log(`TikTok yayınına bağlanıldı! (@${tiktokUsername})`);
}).catch(err => {
    console.error('Bağlanamadı:', err);
});

tiktok.on('chat', data => {
    const msg = {
        type: 'chat',
        username: sanitizeUsername(data.user),
        content: data.comment
    };
    console.log('[TIKTOK]', msg);
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
    }
});

// Bilinmeyen hediyeleri kaydetmek için dosya yolu
const unknownGiftsPath = path.join(__dirname, '../unknown_gifts.json');

// unknown_gifts.json dosyasını oku veya oluştur
function loadUnknownGifts() {
    try {
        if (fs.existsSync(unknownGiftsPath)) {
            return JSON.parse(fs.readFileSync(unknownGiftsPath, 'utf8'));
        }
    } catch (e) {
        console.error('[DEBUG] unknown_gifts.json okunamadı:', e);
    }
    return {};
}

function saveUnknownGift(giftId, giftName) {
    let unknownGifts = loadUnknownGifts();
    if (!unknownGifts[giftId]) {
        unknownGifts[giftId] = giftName || 'Unknown';
        try {
            fs.writeFileSync(unknownGiftsPath, JSON.stringify(unknownGifts, null, 2), 'utf8');
            console.log(`[DEBUG] Bilinmeyen hediye kaydedildi: ${giftId} - ${giftName}`);
        } catch (e) {
            console.error('[DEBUG] unknown_gifts.json yazılamadı:', e);
        }
    }
}

// Hediye olayını dinle
tiktok.on('gift', data => {
    // Hediye değerini hesapla
    let diamondValue = 0;

    // TikTok'un 2024 güncel hediye ID ve coin değerleri
    const giftValues = {
        // 1 coin gifts
        7767: 1,      // February
        6093: 1,      // Football
        5760: 1,      // Weights
        5655: 1,      // Rose
        5269: 1,      // TikTok
        6788: 1,      // Glow Stick
        6784: 1,      // Cake Slice
        6246: 1,      // Thumbs Up
        5282: 10,     // kalp
        6064: 1,      // gg
        7934: 1,      // beni sev
        5319: 5,      // boncuk
        7765: 1,      // Royal Rose
        6890: 1,      // Love You
        7213: 1,      // Squirrel
        7375: 1,      // Lucky Pig
        7712: 1,      // Gold Award
        
        // 5 coin gifts
        5650: 5,      // Mic
        5487: 5,      // Fingerherz
        7501: 5,      // Hello Traveler
        
        // 7 coin gifts
        7759: 7,      // Buy myself flowers
        
        // 8 coin gifts
        7762: 8,      // Watch
        
        // 10 coin gifts
        6125: 10,     // Love You
        7341: 10,     // Panther
        
        // 20 coin gifts
        5658: 20,     // Perfume
        
        // 55 coin gifts
        7391: 55,     // I'm shy
        
        // 99 coin gifts
        6432: 99,     // Star
        5659: 99,     // Paper Crane
        6097: 99,     // Little Crown
        6104: 99,     // Cap
        6427: 99,     // Hat and Mustache
        6525: 99,     // Honorable Person
        6661: 99,     // Kiss your Heart
        6793: 99,     // Ranking Lit
        
        // 100 coin gifts
        7121: 100,    // Marvelous Confetti
        5513: 100,    // Schatztruhe
        5585: 100,    // Confetti
        5660: 100,    // Hand Hearts
        7163: 100,    // Mishka Bear
        
        // 150 coin gifts
        7364: 150,    // Sceptre
        
        // 169 coin gifts
        5729: 169,    // Butterfly
        
        // 199 coin gifts
        5509: 199,    // Sonnenbrille
        5586: 199,    // Herzen
        5734: 199,    // Goggles
        5880: 199,    // Lock and Key
        6436: 199,    // Love Focus
        6437: 199,    // Garland Headpiece
        6671: 199,    // Love You
        6795: 199,    // Ranking Lit
        6796: 199,    // Ranking Lit
        7458: 199,    // Wooly Hat
        7541: 199,    // Monsieur
        7545: 199,    // Feather Hat
        7546: 199,    // Coppola
        7547: 199,    // Guards Hat
        6794: 199,    // Ranking Lit
        6713: 199,    // Cheer For You
        6776: 199,    // Birthday Glasses
        
        // 299 coin gifts
        6007: 299,    // Boxing Gloves
        6265: 299,    // Duck
        6267: 299,    // Corgi
        6752: 299,    // Friend
        6868: 299,    // Hedgehog
        7313: 299,    // Cuddle Season
        7503: 299,    // We Love
        5882: 299,    // Rock 'n' Roll
        7532: 299,    // Dream Team
        7222: 299,    // Full moon
        
        // 399 coin gifts
        5899: 399,    // Swing
        
        // 499 coin gifts
        5731: 499,    // Coral
        6415: 499,    // Music
        
        // 500 coin gifts
        7122: 500,    // Gem Gun
        7168: 500,    // Money Gun
        7282: 500,    // Spaghetti Kiss
        7398: 500,    // Prince
        7688: 500,    // Don't Do It
        
        // 599 coin gifts
        6865: 599,    // Cooper Skates Home
        
        // 600 coin gifts
        6938: 600,    // Mermaid
        7266: 600,    // Applause
        
        // 699 coin gifts
        5897: 699,    // Swan
        7357: 699,    // TikTok Trophy
        
        // 800 coin gifts
        5664: 800,    // Pearl
        
        // 899 coin gifts
        5978: 899,    // Train
        
        // 999 coin gifts
        6233: 999,    // Travel with You
        5976: 999,    // Hot Air Balloon
        
        // 1000 coin gifts
        7123: 1000,   // Shiny air balloon
        5587: 1000,   // Gold Mine
        5596: 1000,   // Sportwagen
        5680: 1000,   // Disco ball
        5886: 1000,   // Galaxy
        6200: 1000,   // Mirror Bloom
        6781: 1000,   // Watermelon Love
        7181: 1000,   // Fondue
        
        // 1088 coin gifts
        6090: 1088,   // Fireworks
        
        // 1200 coin gifts
        7631: 1200,   // Take a Drive
        
        // 1299 coin gifts
        7186: 1299,   // Frozen Magic
        
        // 1500 coin gifts
        5651: 1500,   // Garland
        5955: 1500,   // Champion
        7367: 1500,   // Diamond Ring
        7467: 1500,   // Chasing the Dream
        
        // 1999 coin gifts
        6033: 1999,   // Make-up Box
        6834: 1999,   // Gift Box
        6862: 1999,   // Cooper Flies Home
        7196: 1999,   // Let Us Dance
        6327: 1999,   // Airship
        6789: 1999,   // Red Carpet
        6797: 1999,   // Super Cake
        7529: 1999,   // Mystery Firework
        
        // 2000 coin gifts
        6417: 2000,   // Club
        7182: 2000,   // Raclette
        
        // 2150 coin gifts
        6820: 2150,   // Whale diving
        
        // 2399 coin gifts
        7225: 2399,   // Snow Plough
        
        // 2988 coin gifts
        5765: 2988,   // Motorcycle
        
        // 3000 coin gifts
        6563: 3000,   // Meteor Shower
        5652: 3000,   // Ferris Wheel
        
        // 3999 coin gifts
        6863: 3999,   // Cooper Swims Home
        6835: 3999,   // Gift Box
        
        // 4000 coin gifts
        6148: 4000,   // Flower Overflow
        7466: 4000,   // Cosy Nights
        
        // 4888 coin gifts
        5767: 4888,   // Private Jet
        6646: 4888,   // Unicorn Fantasy
        7124: 4888,   // Signature Jet
        
        // 5000 coin gifts
        7237: 5000,   // Unicorn Fantasy
        7468: 5000,   // Dancing Adam
        
        // 5999 coin gifts
        7626: 5999,   // Truck
        6864: 5999,   // Cooper's Home
        
        // 6000 coin gifts
        5627: 6000,   // Romantic Carriage
        6884: 6000,   // Aqua Car
        
        // 6999 coin gifts
        6790: 6999,   // Celebration Time
        6787: 6999,   // Birthday Party
        
        // 7000 coin gifts
        6089: 7000,   // Sports Car
        
        // 10000 coin gifts
        6149: 10000,  // Interstellar
        6203: 10000,  // Sunset Speedway
        
        // 10999 coin gifts
        6367: 10999,  // Falcon
        
        // 12000 coin gifts
        6892: 12000,  // Race Car
        
        // 15000 coin gifts
        5954: 15000,  // Planet
        
        // 20000 coin gifts
        6751: 20000,  // TikTok Shuttle
        6833: 20000,  // Castle Fantasy
        7125: 20000,  // Premium Shuttle
        
        // 25999 coin gifts
        7400: 25999,  // Adam's Dream
        
        // 26999 coin gifts
        7610: 26999,  // Dragon Flame
        
        // 29999 coin gifts
        6369: 29999,  // Lion
        7505: 29999,  // Winter Lion
        
        // 34000 coin gifts
        7823: 34000,  // Leon and Lion
        
        // 34999 coin gifts
        6038: 34999,  // TikTok Universe
        7811: 34999,  // TikTok Universe
        7312: 34999,  // TikTok Universe+
        
        // 41999 coin gifts
        7603: 41999   // Holiday Universe
    };

    // Önce farklı olası alanları kontrol et
    if (data.coinCount !== undefined) {
        diamondValue = data.coinCount;
    } else if (data.giftValue !== undefined) {
        diamondValue = data.giftValue;
    } else if (data.diamondCount !== undefined) {
        diamondValue = data.diamondCount;
    } else if (data.giftId && giftValues[data.giftId]) {
        diamondValue = giftValues[data.giftId] * (data.repeatCount || 1);
    } else {
        diamondValue = 0;
    }

    // Tekrar sayısını uygula (eğer yukarıda uygulanmadıysa)
    const repeatCount = data.repeatCount || 1;
    // Eğer giftValues kullanıldıysa repeatCount zaten uygulandı, tekrar uygulama
    if (diamondValue && (!data.coinCount && !data.giftValue && !data.diamondCount && !data.giftId)) {
        diamondValue = diamondValue * repeatCount;
    }

    // --- GIFT LOG ---
    try {
        const logDir = path.join(__dirname, '../logs');
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
        const logFile = path.join(logDir, 'tiktok_gift_log.txt');
        const now = new Date();
        const logLine = `[${now.toISOString()}] user: ${sanitizeUsername(data.user)}, giftName: ${data.giftName || 'Unknown'}, giftId: ${data.giftId}, coin: ${diamondValue}, repeat: ${repeatCount}\n`;
        fs.appendFileSync(logFile, logLine, 'utf8');
    } catch (e) {
        console.error('[GIFT LOG] Yazılamadı:', e);
    }
    // --- GIFT LOG ---

    const giftMsg = {
        type: 'gift',
        username: sanitizeUsername(data.user),
        diamondCount: diamondValue,
        giftId: data.giftId,
        giftName: data.giftName || 'Unknown',
        repeatCount: repeatCount
    };

    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(giftMsg));
    }
});

// Beğeni olayını dinle
tiktok.on('like', data => {
    const likeMsg = {
        type: 'like',
        username: sanitizeUsername(data.user),
        likeCount: data.likeCount || 1
    };
    console.log('[TIKTOK] Beğeni:', likeMsg);
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(likeMsg));
    }
});

// WebSocket bağlantı hatası durumunda
ws.on('error', (error) => {
    console.error('WebSocket hatası:', error);
});

// WebSocket bağlantısı kapandığında
ws.on('close', () => {
    console.log('WebSocket bağlantısı kapandı');
});
