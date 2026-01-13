#!/bin/bash

# Script to help debug Docker build issues

echo "Building Docker image with verbose output..."
docker-compose build --no-cache --progress=plain

echo ""
echo "Inspecting built image..."
docker-compose run --rm web ls -laR /app/.next

echo ""
echo "Checking BUILD_ID..."
docker-compose run --rm web cat /app/.next/BUILD_ID

echo ""
echo "Starting container..."
docker-compose up
