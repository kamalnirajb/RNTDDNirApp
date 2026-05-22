export const rtlStyle = (isRTL: boolean) =>
  ({
    flexDirection: isRTL ? 'row-reverse' : 'row',
    writingDirection: isRTL ? 'rtl' : 'ltr',
  } as const);

export const textAlignStyle = (isRTL: boolean) =>
  ({
    textAlign: isRTL ? 'right' : 'left',
  } as const);
