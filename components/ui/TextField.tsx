import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { M3Radius } from '../../constants/shapesM3';
import { ThemeColors, radius, selectionColor, spacing, touch, type } from '../../constants/theme';
import { PixelIcon, PixelIconName } from '../PixelIcon';
import { IconButton } from './IconButton';
import { uiTrace, uiTraceOn } from '../../utils/debug/uiTrace';

export interface TextFieldProps extends TextInputProps {
  /** Visible label above the field. Also the accessibility label unless you pass one. */
  label?: string;
  /** Quiet help under the field. Hidden while there is an error. */
  help?: string;
  /** Error text under the field, with an icon. Marks the field invalid. */
  error?: string;
  /** Pixel icon at the start of the field, such as `search`. */
  leadingIcon?: PixelIconName;
  /** Show a "Clear" button while there is text. */
  clearable?: boolean;
  /** Accessibility label of the clear button. Default "Clear". Say what it clears when a screen has two fields. */
  clearLabel?: string;
  /** Filenames, URLs, paths and numbers: `type.mono`, and no autocorrect or autocapitalize. */
  mono?: boolean;
  /** `md` is 44 dp tall, `lg` is 48 dp (search boxes), `xl` is 60 dp (a tablet's search). Multiline fields grow from `minLines`. */
  size?: 'md' | 'lg' | 'xl';
  /** Multiline only: shortest height, in lines. Default 3. */
  minLines?: number;
  /** Multiline only: tallest height, in lines, before the field scrolls. Default 8. */
  maxLines?: number;
  /** Rendered inside the box after the input, before the clear button (for example a file extension). */
  trailing?: React.ReactNode;
  /**
   * Only the styled input: no border, fill, fixed height, label, help or error. For a caller that owns its
   * container (address bar, find bar). Font, placeholder, selection and cursor colours still come from here.
   */
  bare?: boolean;
  /** The field sits on a `surface` container (a sheet or card): fill with `bg` so it stays visible. Screens leave it off. */
  onSurface?: boolean;
  testID?: string;
}

/** The TextInput instance a ref to a TextField points at. */
export type TextFieldRef = React.ComponentRef<typeof TextInput>;

const LINE_HEIGHT = 1.4;
const DEFAULT_MIN_LINES = 3;
const DEFAULT_MAX_LINES = 8;

/**
 * The one text input. Surface fill, 1 px hairline, accent border on focus, danger border and an
 * icon plus text on error. It forwards its ref to the inner TextInput.
 *
 * Fonts are read at render (through `makeStyles`), so Clean, Retro and Mono switch live.
 */
export const TextField = forwardRef<TextFieldRef, TextFieldProps>(function TextField(
  {
    label,
    help,
    error,
    leadingIcon,
    clearable = false,
    clearLabel = 'Clear',
    onSurface = false,
    mono = false,
    size = 'md',
    trailing,
    bare = false,
    minLines = DEFAULT_MIN_LINES,
    maxLines = DEFAULT_MAX_LINES,
    multiline = false,
    editable = true,
    value,
    onChangeText,
    onFocus,
    onBlur,
    style,
    accessibilityLabel,
    accessibilityHint,
    placeholder,
    autoCapitalize,
    autoCorrect,
    spellCheck,
    testID,
    ...rest
  },
  ref,
) {
  const { colors, expressive } = useTheme();
  const styles = useMemo(() => makeStyles(colors, expressive), [colors, expressive]);
  const inner = useRef<TextFieldRef>(null);
  useImperativeHandle(ref, () => inner.current as TextFieldRef);
  const [focused, setFocused] = useState(false);
  // A one-line field that wraps: the height of the text, so a short entry (or the placeholder) sits mid-box.
  const [contentH, setContentH] = useState(0);

  const disabled = editable === false;
  const invalid = Boolean(error);
  const showClear = clearable && editable && typeof value === 'string' && value.length > 0;
  const fontSize = size === 'md' ? type.size.base : type.size.lg;
  const lineHeight = Math.round(fontSize * LINE_HEIGHT);

  const traceLabel = accessibilityLabel ?? label ?? placeholder;
  const handleFocus = useCallback<NonNullable<TextInputProps['onFocus']>>(
    (e) => {
      setFocused(true);
      // Debug trace (level 2 builds only): which field has the keyboard.
      if (uiTraceOn()) uiTrace().setFocus(traceLabel);
      onFocus?.(e);
    },
    [onFocus, traceLabel],
  );
  const handleBlur = useCallback<NonNullable<TextInputProps['onBlur']>>(
    (e) => {
      setFocused(false);
      if (uiTraceOn()) uiTrace().setFocus(null);
      onBlur?.(e);
    },
    [onBlur],
  );
  const clear = useCallback(() => {
    onChangeText?.('');
    inner.current?.focus();
  }, [onChangeText]);

  const borderColor = invalid ? colors.danger : focused && !disabled ? colors.accent : expressive ? 'transparent' : colors.borderStrong;
  const pill = expressive && size === 'lg' && !multiline;
  const minHeight = size === 'xl' ? touch.min + spacing.lg : pill || size === 'lg' ? touch.min + spacing.xs : touch.min;
  const boxHeight = multiline
    ? { minHeight: Math.max(minHeight, minLines * lineHeight + spacing.md * 2), maxHeight: maxLines * lineHeight + spacing.md * 2 }
    : { minHeight };

  const hasText = typeof value === 'string' && value.length > 0;
  const textH = hasText && contentH > 0 ? contentH : lineHeight;
  // A tall box starts its text at the top; only a box one line high centres it.
  const centred = multiline && minLines <= 1;
  const padV = centred ? Math.max(spacing.md, ((boxHeight.minHeight ?? 0) - textH) / 2) : spacing.md;

  if (bare) {
    return (
      <TextInput
        ref={inner}
        value={value}
        onChangeText={onChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        editable={editable}
        multiline={multiline}
        placeholder={placeholder}
        placeholderTextColor={expressive ? colors.textMuted : colors.textFaint}
        // A see-through highlight, so selected text stays readable; the handles and cursor stay solid.
        selectionColor={selectionColor(colors)}
        selectionHandleColor={colors.accent}
        cursorColor={colors.accent}
        autoCapitalize={autoCapitalize ?? (mono ? 'none' : undefined)}
        autoCorrect={autoCorrect ?? (mono ? false : undefined)}
        spellCheck={spellCheck ?? (mono ? false : undefined)}
        accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
        accessibilityHint={accessibilityHint}
        testID={testID}
        style={[mono ? styles.inputMono : styles.inputBody, { fontSize }, !multiline && styles.inputBareSingle, disabled && styles.inputDisabled, style]}
        {...rest}
      />
    );
  }

  const hint = invalid ? `Error: ${error}` : help ? help : undefined;
  const a11yLabel = accessibilityLabel ?? label ?? placeholder;

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, boxHeight, pill && styles.boxPill, multiline && styles.boxMulti, onSurface && styles.boxOnSurface, onSurface && expressive && styles.boxOnSurfaceStep, { borderColor }]}>
        {leadingIcon ? (
          <View style={[styles.lead, multiline && styles.leadMulti]}>
            <PixelIcon name={leadingIcon} size={expressive ? 20 : 16} color={expressive ? colors.text : colors.textMuted} />
          </View>
        ) : null}
        <TextInput
          ref={inner}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          editable={editable}
          multiline={multiline}
          placeholder={placeholder}
          placeholderTextColor={expressive ? colors.textMuted : colors.textFaint}
          // A see-through highlight, so selected text stays readable; the handles and cursor stay solid.
          selectionColor={selectionColor(colors)}
          selectionHandleColor={colors.accent}
          cursorColor={colors.accent}
          autoCapitalize={autoCapitalize ?? (mono ? 'none' : undefined)}
          autoCorrect={autoCorrect ?? (mono ? false : undefined)}
          spellCheck={spellCheck ?? (mono ? false : undefined)}
          accessibilityLabel={a11yLabel}
          accessibilityHint={accessibilityHint ?? hint}
          accessibilityState={{ disabled }}
          testID={testID}
          {...(multiline ? WEB_ONE_ROW : null)}
          onContentSizeChange={(e) => {
            setContentH(e.nativeEvent.contentSize.height);
            rest.onContentSizeChange?.(e);
          }}
          style={[
            mono ? styles.inputMono : styles.inputBody,
            { fontSize, lineHeight: multiline ? lineHeight : undefined },
            multiline ? (onSurface ? styles.inputMultiOnSurface : styles.inputMulti) : styles.inputSingle,
            multiline && minLines === 1 && styles.inputMultiOnSurface,
            multiline && { paddingTop: padV, paddingBottom: padV },
            multiline && !centred && styles.inputTop,
            // Fill the box height so the entered text sits mid-field, not only the placeholder.
            !multiline && { height: minHeight },
            disabled && styles.inputDisabled,
            style,
          ]}
          {...rest}
        />
        {trailing ? <View style={[styles.lead, multiline && styles.leadMulti]}>{trailing}</View> : null}
        {showClear ? (
          <IconButton icon="close" size={16} onPress={clear} accessibilityLabel={clearLabel} testID={testID ? `${testID}-clear` : undefined} />
        ) : null}
      </View>
      {invalid ? (
        <View style={styles.message} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <PixelIcon name="warning" size={16} color={colors.danger} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : help ? (
        <Text style={styles.help}>{help}</Text>
      ) : null}
    </View>
  );
});

// The browser draws its own focus outline on a text input; on the web preview that was a yellow box inside the field.
// A web textarea starts two rows tall; one row lets the padding below set the height, so text sits mid-field.
const WEB_ONE_ROW = (Platform.OS === 'web' ? { rows: 1 } : {}) as object;
const NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0, scrollbarWidth: 'none' } : {}) as object;

const makeStyles = (c: ThemeColors, expressive: boolean) =>
  StyleSheet.create({
    wrap: { gap: spacing.xs },
    label: { ...type.bodyStrong, fontSize: type.size.sm, color: c.text },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: spacing.md,
      paddingRight: spacing.xs,
      gap: spacing.sm,
      // Expressive: a step darker than a card, so the field stands out on the light page and on a white card alike.
      backgroundColor: expressive ? c.surfaceRaised : c.surface,
      borderWidth: expressive ? 0 : 1,
      borderRadius: expressive ? 20 : radius.md, // design-exception: sheet field corner 20
    },
    boxPill: { borderRadius: 30, paddingLeft: spacing.lg }, // design-exception: sheet search bar fully rounded
    boxMulti: { alignItems: 'center', paddingRight: spacing.md },
    // Multiline fields on a surface (sheet or card) keep the text centred vertically, not only the placeholder.
    inputMultiOnSurface: { paddingVertical: spacing.md, textAlignVertical: 'center', includeFontPadding: false, alignSelf: 'stretch' },
    boxOnSurface: { backgroundColor: c.bg },
    // Expressive houses sheets and cards on the surface role, so a field on one takes the next step up (s2) instead of
    // the page colour: that was near-black on a dark sheet and hid the field and its placeholder.
    boxOnSurfaceStep: { backgroundColor: c.surfaceRaised },
    lead: { justifyContent: 'center' },
    leadMulti: { paddingTop: spacing.md },
    inputBody: { ...type.body, flex: 1, minWidth: 0, color: c.text, textAlignVertical: 'center', ...NO_OUTLINE },
    // Expressive types links and names in the same face as the rest of the app; Classic keeps its mono face.
    inputMono: { ...(expressive ? type.body : type.mono), flex: 1, minWidth: 0, color: c.text, ...NO_OUTLINE },
    // Centred in the field's height with equal top and bottom padding: the text and its placeholder sit mid-field on
    // every platform, and Android adds no extra font padding.
    inputSingle: { paddingVertical: spacing.sm, textAlignVertical: 'center', includeFontPadding: false },
    // A bare one-line field has no box around it, so its text and placeholder centre in whatever height it is given.
    inputBareSingle: { paddingVertical: 0, textAlignVertical: 'center', includeFontPadding: false },
    inputMulti: { paddingVertical: spacing.md, textAlignVertical: 'center', alignSelf: 'stretch' },
    inputTop: { textAlignVertical: 'top' },

    inputDisabled: { color: c.textFaint },
    message: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    error: { ...type.body, flex: 1, fontSize: type.size.sm, color: c.danger },
    help: { ...type.body, fontSize: type.size.sm, color: c.textMuted },
  });
