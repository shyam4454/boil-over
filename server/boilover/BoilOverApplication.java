package boilover;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/** Starts everything. Spring finds the other classes in this package and connects them. */
@SpringBootApplication
@ConfigurationPropertiesScan
public class BoilOverApplication {
    public static void main(String[] args) {
        SpringApplication.run(BoilOverApplication.class, args);
    }
}
