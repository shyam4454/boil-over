package boilover;

/** Something useful that stands in the kitchen until a kettle touches it. x and y are its centre. */
record Item(long id, Kind kind, double x, double y) {
    /** client/items.js draws the same ones. */
    enum Kind {
        WATER(null),
        ICE(null),
        PAN(null),
        TRIPLE(Weapon.TRIPLE),
        HEAVY(Weapon.HEAVY),
        BOUNCY(Weapon.BOUNCY),
        JET(Weapon.JET),
        PEAS(Weapon.PEAS),
        TOAST(Weapon.TOAST);

        /** Null if this item is not a weapon. */
        final Weapon weapon;

        Kind(Weapon weapon) {
            this.weapon = weapon;
        }
    }

    static final double RADIUS = 20;

    boolean touches(Player player) {
        return x + RADIUS > player.x && x - RADIUS < player.x + Player.WIDTH
            && y + RADIUS > player.y && y - RADIUS < player.y + Player.HEIGHT;
    }
}
