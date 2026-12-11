const bwipjs = require('bwip-js');

const generateBarcode = async (text) => {
    const value = typeof text === 'string' ? text.trim() : '';
    if (!value) {
        throw new Error('A non-empty SKU is required to generate a barcode');
    }

    const png = await bwipjs.toBuffer({
        bcid: 'code128',
        text: value,
        scale: 3,
        height: 15,
        includetext: true,
        textxalign: 'center',
        textsize: 12,
        paddingwidth: 8,
        paddingheight: 4,
        backgroundcolor: 'FFFFFF',
    });

    return `data:image/png;base64,${png.toString('base64')}`;
};

module.exports = { generateBarcode };
