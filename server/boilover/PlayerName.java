package boilover;

/** Cleans the name that a browser asks for. The text comes from outside, so we never trust it. */
final class PlayerName {
    static final int LONGEST = 12;

    /** Everything except letters and accents of any language, digits, spaces and a few signs. */
    private static final String NOT_ALLOWED = "[^\\p{L}\\p{M}\\p{N} _.'-]";

    private PlayerName() {}

    /** Returns the replacement if nothing useful is left. */
    static String clean(String wanted, String replacement) {
        if (wanted == null) return replacement;
        String cleaned = wanted.replaceAll(NOT_ALLOWED, "").strip();
        if (cleaned.length() > LONGEST) cleaned = cleaned.substring(0, LONGEST).strip();
        // Cutting can leave half of a character that needs two places
        if (!cleaned.isEmpty() && Character.isHighSurrogate(cleaned.charAt(cleaned.length() - 1))) {
            cleaned = cleaned.substring(0, cleaned.length() - 1);
        }
        return cleaned.isEmpty() ? replacement : cleaned;
    }
}
