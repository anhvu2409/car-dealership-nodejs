const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');

function searchKey(car) {
    const fuel = { Petrol: 'xăng', Diesel: 'dầu', Electric: 'điện' }[car.fuel];
    return fold([car.name, car.brand, car.fuel, fuel, car.seats && car.seats + ' chỗ'].join(' '));
}

function decodePhoto(data) {
    if (typeof data !== 'string' || !data || data.length > 8388608) return null;
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length < 12 || bytes.toString('base64') !== data) return null;
    let mime;
    if (bytes.readUInt32BE(0) === 0x89504e47) mime = 'image/png';
    else if (bytes.readUIntBE(0,3) === 0xffd8ff) mime = 'image/jpeg';
    else if (bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') mime = 'image/webp';
    return mime ? { mime, bytes } : null;
}

module.exports = { fold, searchKey, decodePhoto };
