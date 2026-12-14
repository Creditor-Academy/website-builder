
pipeline {
    agent any

    options {
        timeout(time: 30, unit: 'MINUTES')
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        APP_PATH = '/var/www/frontend/website-builder'
        PUPPETEER_EXECUTABLE_PATH = '/usr/bin/google-chrome'
    }

    stages {

        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Creditor-Academy/website-builder.git'
            }
        }

        stage('Verify Server Requirements') {
            steps {
                sh '''
                    set -e

                    node --version
                    npm --version
                    "$PUPPETEER_EXECUTABLE_PATH" --version

                    test -d "$APP_PATH"
                    test -f .env.production

                    echo "Server requirements verified."
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    set -e
                    npm install --no-audit --no-fund
                '''
            }
        }

        stage('Verify Puppeteer') {
            steps {
                sh '''
                    set -e
                    npm ls puppeteer puppeteer-core
                '''
            }
        }

        stage('Production Build') {
            steps {
                sh '''
                    set -e
                    npm run build

                    test -s dist/index.html

                    echo "Production build successful."
                    du -sh dist
                '''
            }
        }

        stage('Validate Nginx') {
            steps {
                sh '''
                    set -e
                    sudo nginx -t
                '''
            }
        }

        stage('Deploy to Production') {
            steps {
                sh '''
                    set -eu

                    TARGET="$APP_PATH/dist"
                    BACKUP="$APP_PATH/dist-backup-$(date +%Y%m%d-%H%M%S)-$BUILD_NUMBER"

                    if [ ! -d "$TARGET" ]; then
                        echo "ERROR: Existing production dist not found."
                        exit 1
                    fi

                    echo "Creating production backup..."
                    sudo cp -a "$TARGET" "$BACKUP"

                    rollback() {
                        echo "Deployment failed. Restoring previous dist..."
                        sudo rm -rf "$TARGET"
                        sudo cp -a "$BACKUP" "$TARGET"
                        sudo nginx -t
                        sudo systemctl reload nginx
                    }

                    if ! sudo rsync -a --delete dist/ "$TARGET/"; then
                        rollback
                        exit 1
                    fi

                    if ! sudo chown -R www-data:www-data "$TARGET"; then
                        rollback
                        exit 1
                    fi

                    if ! sudo nginx -t; then
                        rollback
                        exit 1
                    fi

                    if ! sudo systemctl reload nginx; then
                        rollback
                        exit 1
                    fi

                    echo "Production deployment successful."
                    echo "Backup location: $BACKUP"
                '''
            }
        }

        stage('Install Nginx Config') {
            steps {
                sh '''
                    set -e
                    bash deploy/install-nginx.sh
                '''
            }
        }

        stage('Post Deployment Verification') {
            steps {
                sh '''
                    set -e

                    sudo systemctl is-active nginx
                    test -s "$APP_PATH/dist/index.html"

                    echo "Production verification passed."
                '''
            }
        }
    }

    post {
        success {
            echo 'SUCCESS: Frontend production deployment completed.'
        }

        failure {
            echo 'FAILED: Check Jenkins Console Output.'
        }

        always {
            cleanWs()
        }
    }
}
