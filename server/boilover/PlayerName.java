package boilover;

import java.util.Collection;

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
        cleaned = cut(cleaned, LONGEST);
        return cleaned.isEmpty() ? replacement : cleaned;
    }

    /** Adds a number if somebody in the room already has this name, for example "Bubbles 2". */
    static String makeUnique(String name, Collection<String> taken) {
        String unique = name;
        for (int number = 2; isTaken(unique, taken); number++) {
            String ending = " " + number;
            unique = cut(name, LONGEST - ending.length()) + ending;
        }
        return unique;
    }

    private static boolean isTaken(String name, Collection<String> taken) {
        return taken.stream().anyMatch(name::equalsIgnoreCase);
    }

    private static String cut(String name, int length) {
        if (name.length() <= length) return name;
        String start = name.substring(0, length);
        // Cutting can leave half of a character that needs two places
        if (Character.isHighSurrogate(start.charAt(length - 1))) start = start.substring(0, length - 1);
        return start.strip();
    }
}
