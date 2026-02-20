# Base image with Python
FROM python:3.9-slim

# Install G++ for C++ support
RUN apt-get update && \
    apt-get install -y g++ && \
    rm -rf /var/lib/apt/lists/*

# Create working directory
WORKDIR /app

# The container will be used with 'docker run ... <cmd>', so no default CMD needed
# or we can set it to a shell
CMD ["/bin/bash"]
