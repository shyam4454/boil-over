# Builds the game into one small image that a hosting company can run.

# Step 1: build the jar. The tests run before a push, so they are skipped here.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
# Download the libraries first. Docker keeps this layer, so later builds are much faster.
RUN sh ./mvnw -B -q dependency:go-offline
COPY config config
COPY client client
COPY server server
RUN sh ./mvnw -B -q package -DskipTests

# Step 2: keep only Java and the jar, without the build tools.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/boil-over.jar boil-over.jar
# A normal user, so that a break-in could not control the whole container
RUN useradd --system game
USER game
EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=70", "-jar", "boil-over.jar"]
