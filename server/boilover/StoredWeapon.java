package boilover;

/** A weapon that a player carries but does not hold. Its time stands still. */
record StoredWeapon(Weapon weapon, int ticks, int shots) {
}
