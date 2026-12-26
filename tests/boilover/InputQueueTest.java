package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class InputQueueTest {
    @Test
    void usesPressesInOrderAndThenRepeatsTheLastOne() {
        InputQueue inputs = new InputQueue();
        inputs.add(4);
        inputs.add(6);
        assertEquals(4, inputs.next());
        assertEquals(6, inputs.next());
        assertEquals(6, inputs.next());
        assertEquals(2, inputs.used());   // repeating is not using
    }

    @Test
    void letsGoOfTheButtonsAfterALongSilence() {
        InputQueue inputs = new InputQueue();
        inputs.add(4);
        inputs.next();
        for (int i = 0; i < InputQueue.LONGEST_REPEAT; i++) assertEquals(4, inputs.next());
        assertEquals(0, inputs.next());
        inputs.add(2);
        assertEquals(2, inputs.next());
    }

    @Test
    void dropsAndCountsTheOldestWhenFull() {
        InputQueue inputs = new InputQueue();
        for (int i = 1; i <= InputQueue.LIMIT + 2; i++) inputs.add(i);
        assertEquals(2, inputs.used());
        assertEquals(3, inputs.next());
    }

    @Test
    void aDroppedTapOnTheSwitchButtonStillCountsOnce() {
        InputQueue queue = new InputQueue();
        for (int i = 0; i < 4; i++) queue.add(Fight.SWITCH);
        for (int i = 0; i < InputQueue.LIMIT; i++) queue.add(Movement.RIGHT);   // all at once, after a freeze
        assertEquals(Movement.RIGHT | Fight.SWITCH, queue.next());
        assertEquals(Movement.RIGHT, queue.next());
    }
}
