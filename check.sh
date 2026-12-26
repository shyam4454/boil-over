#!/bin/sh
cd "$(dirname "$0")" || exit 1
sh ./mvnw -q test && echo "All tests passed."
