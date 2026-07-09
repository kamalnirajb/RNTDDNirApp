import { rtlStyle, textAlignStyle } from '../src/utils/rtl';

describe('rtlStyle', () => {
  it('returns row and ltr direction for LTR', () => {
    const style = rtlStyle(false);
    expect(style).toEqual({ flexDirection: 'row', writingDirection: 'ltr' });
  });

  it('returns row-reverse and rtl direction for RTL', () => {
    const style = rtlStyle(true);
    expect(style).toEqual({ flexDirection: 'row-reverse', writingDirection: 'rtl' });
  });
});

describe('textAlignStyle', () => {
  it('returns left alignment for LTR', () => {
    const style = textAlignStyle(false);
    expect(style).toEqual({ textAlign: 'left' });
  });

  it('returns right alignment for RTL', () => {
    const style = textAlignStyle(true);
    expect(style).toEqual({ textAlign: 'right' });
  });
});
