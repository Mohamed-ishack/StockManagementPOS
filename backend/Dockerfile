# Stage 1: Build Spring Boot Application
FROM maven:3.9-eclipse-temurin-21-alpine AS builder

WORKDIR /app

# Copy maven descriptor and application source
COPY pom.xml .
COPY src ./src

# Package production executable jar
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal Production Runtime
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Security: Create non-root system group and user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy compiled artifact from build stage
COPY --from=builder /app/target/stock-management-system-*.jar app.jar

# Assign ownership to non-root user
RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 8080

# Container Healthcheck targeting Spring Boot /api/health endpoint
HEALTHCHECK --interval=15s --timeout=5s --start-period=40s --retries=5 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/api/health || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
