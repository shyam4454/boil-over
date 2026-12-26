package boilover;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class ConnectionTest {
    private final Connection connection = new Connection();

    private static long at(long millis) {
        return TimeUnit.MILLISECONDS.toNanos(millis);
    }

    @Test
    void measuresTheTimeToTheBrowserAndBack() {
        connection.ask(1, at(0));
        connection.answer(0, at(50));    // sent before the browser saw the question
        connection.answer(1, at(180));
        connection.answer(1, at(200));   // only the first answer counts
        assertEquals(180, connection.pingMillis());
    }

    @Test
    void measuresAgainWithTheNextQuestion() {
        connection.ask(1, at(0));
        connection.answer(1, at(180));
        connection.ask(0, at(2000));
        connection.answer(0, at(2090));
        assertEquals(90, connection.pingMillis());
    }

    @Test
    void anAnswerToAnOldQuestionNeverLooksFast() {
        connection.ask(1, at(0));
        connection.ask(0, at(2000));
        connection.answer(1, at(2500));
        connection.ask(1, at(4000));
        connection.answer(1, at(4010));
        assertEquals(Connection.LONGEST_PING_MILLIS, connection.pingMillis());
    }
}
