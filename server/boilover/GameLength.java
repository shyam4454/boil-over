package boilover;

/** When a round ends: after some minutes, or when somebody has enough points. The browser chooses one when it creates the room. */
enum GameLength {
    MINUTES_3(3, 0),
    MINUTES_6(6, 0),
    MINUTES_9(9, 0),
    MINUTES_12(12, 0),
    POINTS_10(0, 10),
    POINTS_20(0, 20),
    POINTS_25(0, 25);

    /** 0 if only the points count. */
    final int ticks;

    /** 0 if only the time counts. */
    final int points;

    GameLength(int minutes, int points) {
        this.ticks = minutes * 60 * Room.TICKS_PER_SECOND;
        this.points = points;
    }

    boolean isTimed() {
        return ticks > 0;
    }
}
