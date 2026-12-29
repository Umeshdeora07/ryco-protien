// Everything you are likely to change lives in this file.
export const SHOP = {
  instagram: '',          // e.g. 'https://instagram.com/yourpage' - shows a footer link once filled in
  email: '',              // shows a footer link once filled in
  priceIsSample: true,    // set to false when the prices below are real
};

// To add a flavour: copy a block, change the values, then run tools/render.html (see README) for its picture.
export const FLAVOURS = {
  chocolate: {
    name: 'Chocolate',
    price: 2499,
    size: '1 kg tub',
    blurb: 'Deep cocoa flavour with a thick, smooth finish. Made for milk, and good with coffee.',
    world: '#8fd3f4',     // page background
    drip: '#4a1f12',      // the melting band and the flood
    dripEdge: '#2b0f08',
    dripShine: '#9a5a3f',
    onDrip: '#fff4dc',    // text on top of the drip colour
    tub: '#35130b',
    label: '#ff5230',
    labelDrip: '#35130b',
    labelInk: '#fff4dc',
    powder: '#7a4630',
    shake: '#80411f',
  },
  vanilla: {
    name: 'Vanilla',
    price: 2499,
    size: '1 kg tub',
    blurb: 'Soft, creamy vanilla that blends easily with fruit, oats or coffee.',
    world: '#ffcf3f',
    drip: '#fff3d3',
    dripEdge: '#e9c980',
    dripShine: '#ffffff',
    onDrip: '#2b100a',
    tub: '#fff6e2',
    label: '#1d6fe0',
    labelDrip: '#fff3d3',
    labelInk: '#fff6e2',
    powder: '#f3dfae',
    shake: '#f6e3b4',
  },
};
