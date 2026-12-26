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
        GRAPES(Weapon.GRAPES),
        TOAST(Weapon.TOAST),
        SOAP(Weapon.SOAP),
        BUBBLE(Weapon.BUBBLE),
        SODA(Weapon.SODA),
        EGG(Weapon.EGG),
        /** Only in the fridge. See Items. */
        FREEZE(Weapon.FREEZE),
        /** Only in front of the pictures. See Items. */
        TACKS(Weapon.TACKS);

        /** Null if this item is not a weapon. */
        final Weapon weapon;

        Kind(Weapon weapon) {
            this.weapon = weapon;
        }
    }

    static final double RADIUS = 20;

    /** The fridge is solid, so a kettle that touches its side must be able to reach the middle. */
    private static final double REACH_INTO_FRIDGE = 60;

    boolean touches(Player player) {
        double reach = kind == Kind.FREEZE ? REACH_INTO_FRIDGE : RADIUS;
        return x + reach > player.x && x - reach < player.x + Player.WIDTH
            && y + reach > player.y && y - reach < player.y + Player.HEIGHT;
    }
}
