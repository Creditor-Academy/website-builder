
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
    }

    environment {
        APP_PATH = '/var/www/frontend/website-builder'
        PUPPETEER_EXECUTABLE_PATH = '/usr/bin/google-chrome'
    }

    stages {

        stage('Checkout') {
            steps {
                deleteDir()
                checkout scm
                echo 'Checkout completed.'
            }
        }

        stage('Verify Server Requirements') {
            steps {
                sh '''
                    set -eu

                    echo "Checking Node.js..."
                    node --version

                    echo "Checking npm..."
                    npm --version

                    echo "Checking Chrome..."
                    test -x "$PUPPETEER_EXECUTABLE_PATH"
                    "$PUPPETEER_EXECUTABLE_PATH" --version

                    echo "Checking application directory..."
                    test -d "$APP_PATH"

                    echo "Checking environment file..."
                    test -f "$APP_PATH/.env"
                    test -r "$APP_PATH/.env"

                    echo "Server requirements verified."
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    set -eu

                    echo "Installing dependencies..."

                    npm install --no-audit --no-fund

                    echo "Dependencies installed successfully."
                '''
            }
        }

        stage('Verify Puppeteer') {
            steps {
                sh '''
                    set -eu

                    echo "Verifying Puppeteer..."

                    npm ls puppeteer puppeteer-core

                    echo "Checking Chrome executable..."
                    test -x "$PUPPETEER_EXECUTABLE_PATH"

                    echo "Puppeteer verification successful."
                '''
            }
        }

        stage('Production Build') {
            steps {
                sh '''
                    set -eu

                    echo "Preparing production environment..."

                    cp "$APP_PATH/.env" .env
                    chmod 600 .env

                    echo "Environment file copied successfully."

                    echo "Starting production build..."

                    npm run build

                    if [ ! -s dist/index.html ]; then
                        echo "ERROR: Build output missing."
                        exit 1
                    fi

                    echo "Production build successful."
                    du -sh dist
                '''
            }
        }

        stage('Validate Nginx') {
            steps {
                sh '''
                    set -eu

                    echo "Validating Nginx configuration..."

                    sudo -n nginx -t

                    echo "Nginx validation successful."
                '''
            }
        }

        stage('Deploy to Production') {
            steps {
                sh '''
                    set -eu

                    TARGET="$APP_PATH/dist"
                    BACKUP="$APP_PATH/dist-backup-$(date +%Y%m%d-%H%M%S)-$BUILD_NUMBER"

                    echo "Checking build output..."
                    test -s dist/index.html

                    echo "Checking existing production dist..."
                    if [ ! -d "$TARGET" ]; then
                        echo "ERROR: Production dist directory not found."
                        exit 1
                    fi

                    echo "Creating production backup..."
                    sudo -n cp -a "$TARGET" "$BACKUP"

                    echo "Backup created: $BACKUP"

                    rollback() {
                        echo "Deployment failed. Attempting rollback..."

                        if sudo -n rsync -a --delete "$BACKUP/" "$TARGET/" &&
                           sudo -n chown -R www-data:www-data "$TARGET" &&
                           sudo -n nginx -t &&
                           sudo -n systemctl reload nginx; then

                            echo "Rollback completed successfully."
                        else
                            echo "CRITICAL: Automatic rollback failed."
                            echo "Manual recovery may be required."
                            echo "Backup location: $BACKUP"
                        fi
                    }

                    echo "Deploying frontend files..."

                    if ! sudo -n rsync -a --delete dist/ "$TARGET/"; then
                        rollback
                        exit 1
                    fi

                    echo "Updating file ownership..."

                    if ! sudo -n chown -R www-data:www-data "$TARGET"; then
                        rollback
                        exit 1
                    fi

                    echo "Validating Nginx..."

                    if ! sudo -n nginx -t; then
                        rollback
                        exit 1
                    fi

                    echo "Reloading Nginx..."

                    if ! sudo -n systemctl reload nginx; then
                        rollback
                        exit 1
                    fi

                    echo "Checking Nginx status..."

                    if ! sudo -n systemctl is-active --quiet nginx; then
                        rollback
                        exit 1
                    fi

                    if [ ! -s "$TARGET/index.html" ]; then
                        rollback
                        exit 1
                    fi

                    echo "Production deployment successful."
                    echo "Backup retained at: $BACKUP"
                '''
            }
        }

        stage('Post Deployment Verification') {
            steps {
                sh '''
                    set -eu

                    echo "Verifying production deployment..."

                    test -s "$APP_PATH/dist/index.html"

                    sudo -n systemctl is-active nginx

                    echo "Post deployment verification successful."
                '''
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: Frontend pipeline completed successfully.'
        }

        failure {
            echo 'FAILURE: Pipeline failed. Check Jenkins Console Output.'
        }

        always {
            sh '''
                rm -f .env
                echo "Workspace environment cleanup completed."
            '''
            cleanWs()
        }
    }
}
