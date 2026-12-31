# pg_dump 18 (matches the db service) plus the AWS CLI, to ship dumps to S3.
FROM postgres:18-alpine
RUN apk add --no-cache aws-cli
COPY backup.sh backup-loop.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/backup.sh /usr/local/bin/backup-loop.sh
# The postgres image's entrypoint would start a server; this container only runs the loop.
ENTRYPOINT []
CMD ["backup-loop.sh"]
