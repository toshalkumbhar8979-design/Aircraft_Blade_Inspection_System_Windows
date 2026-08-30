#!/bin/bash

# Get all active IPv4 addresses (excluding localhost)
IPS=$(ifconfig | grep "inet " | awk '{print $2}' | grep -v "127.0.0.1")

echo "================================================="
echo "   BLADE INSPECTION STATION - DIGITAL TWIN"
echo "================================================="
echo "Starting local web server..."
echo "To access the HMI from your iPad, open Safari and try the following links:"
echo ""
for ip in $IPS; do
    echo "   http://$ip:8080"
done
echo ""
echo "Press Ctrl+C to stop the server."
echo "================================================="

python3 -m http.server 8080
